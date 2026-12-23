"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";

type Auth = {
  user: User | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<unknown>;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
};
const AuthContext = createContext<Auth | null>(null);
const LiveContext = createContext("Connecting to live updates");
function LiveUpdates({
  userId,
  children,
}: {
  userId?: string;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const [status, setStatus] = useState("Connecting to live updates");
  useEffect(() => {
    const events = new EventSource(
      userId ? "/api/events" : "/api/events/public",
    );
    let live = false;
    events.onopen = () => {
      live = true;
      setStatus("Live updates on");
    };
    events.onerror = () => {
      live = false;
      setStatus("Reconnecting; refreshing every 30 seconds");
      if (userId) void client.invalidateQueries({ queryKey: ["me"] });
    };
    events.addEventListener("changed", (event) => {
      try {
        const { keys } = JSON.parse(event.data) as { keys: string[] };
        void client.invalidateQueries({
          predicate: (query) => keys.includes(String(query.queryKey[0])),
        });
      } catch {
        /* A malformed event can be recovered by the next refresh. */
      }
    });
    events.addEventListener("session-ended", () => {
      events.close();
      void client.cancelQueries();
      client.removeQueries({
        predicate: (query) => query.queryKey[0] !== "me",
      });
      client.setQueryData(["me"], null);
    });
    const fallback = setInterval(() => {
      if (!live) void client.invalidateQueries();
    }, 30000);
    return () => {
      events.close();
      clearInterval(fallback);
    };
  }, [client, userId]);
  return <LiveContext.Provider value={status}>{children}</LiveContext.Provider>;
}
export function useLiveStatus() {
  return useContext(LiveContext);
}
function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return (await api<{ user: User }>("/auth/me")).user;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    retry: false,
    staleTime: 60000,
  });
  return (
    <AuthContext.Provider
      value={{
        user: query.data || null,
        loading: query.isLoading,
        error: query.error,
        refresh: query.refetch,
        setUser: (user) => {
          client.removeQueries({
            predicate: (query) => query.queryKey[0] !== "me",
          });
          client.setQueryData(["me"], user);
        },
        logout: async () => {
          await api("/auth/logout", { method: "POST", body: "{}" });
          await client.cancelQueries();
          client.removeQueries({
            predicate: (query) => query.queryKey[0] !== "me",
          });
          client.setQueryData(["me"], null);
        },
      }}
    >
      <LiveUpdates userId={query.data?.id}>{children}</LiveUpdates>
    </AuthContext.Provider>
  );
}
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30000, retry: 1, refetchOnWindowFocus: true },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be inside Providers.");
  return value;
}
