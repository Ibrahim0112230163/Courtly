"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers";
import { ErrorBox, Loading } from "@/components/ui";
export default function DashboardRedirect() {
  const { user, loading, error, refresh } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !error)
      router.replace(
        user ? `/dashboard/${user.role}` : "/login?next=/dashboard",
      );
  }, [user, loading, error, router]);
  return error ? (
    <ErrorBox error={error} retry={() => refresh()} />
  ) : (
    <Loading />
  );
}
