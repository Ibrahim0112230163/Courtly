"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { ArrowUpRight, Eye, EyeOff } from "lucide-react";
import { api, safeNext } from "@/lib/api";
import type { AppConfig, Role, User } from "@/lib/types";
import { useAuth } from "./providers";
import { ErrorBox } from "./ui";

export function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const config = useQuery({
    queryKey: ["config"],
    queryFn: () => api<AppConfig>("/config"),
  });
  async function authenticate(path: string, body: object) {
    setBusy(true);
    setError(null);
    try {
      const { user } = await api<{ user: User }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setUser(user);
      router.replace(safeNext(params.get("next"), `/dashboard/${user.role}`));
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }
  function demo(role: Role) {
    setEmail(`${role}@courtly.local`);
    setPassword("CourtlyDemo123!");
  }
  return (
    <div className="container auth-page">
      <div className="auth-story">
        <div className="eyebrow">THERE’S A GAME WITH YOUR NAME ON IT.</div>
        <h1>
          Welcome to
          <br />
          your next
          <br />
          <em>good game.</em>
        </h1>
        <p>
          A familiar court. A new teammate.
          <br />A reason to put your phone down.
        </p>
        <div className="auth-court" aria-hidden="true">
          <i />
          <span>✳</span>
        </div>
        <span className="auth-story-bottom">
          MORE CONNECTION. MORE COURT TIME.
        </span>
      </div>
      <div className="auth-form-wrap">
        <div className="eyebrow">
          {register ? "COME ON IN" : "GOOD TO SEE YOU AGAIN"}
        </div>
        <h2>{register ? "Join the game." : "Welcome back."}</h2>
        <p>
          {register
            ? "A little more play starts right here."
            : "Your court is calling. Let’s get you back out there."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (register && new TextEncoder().encode(password).length > 72) {
              setError(new Error("Password must be at most 72 UTF-8 bytes."));
              return;
            }
            void authenticate(
              register ? "/auth/register" : "/auth/login",
              register ? { name, email, password } : { email, password },
            );
          }}
        >
          {register && (
            <label className="field">
              Your name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What should we call you?"
              />
            </label>
          )}
          <label className="field">
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label className="field">
            Password
            <div className="password-input">
              <input
                type={show ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={register ? 10 : 1}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  register ? "At least 10 characters" : "Your password"
                }
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error ? <ErrorBox error={error} /> : null}
          <button className="button button-dark full" disabled={busy}>
            {busy
              ? "One moment…"
              : register
                ? "Create your account"
                : "Let’s play"}
            <ArrowUpRight size={18} />
          </button>
        </form>
        <div className="or-divider">
          <span>or keep it simple</span>
        </div>
        {config.data?.googleClientId ? (
          <div className="google-button">
            <GoogleOAuthProvider clientId={config.data.googleClientId}>
              <GoogleLogin
                onSuccess={(r) => {
                  if (r.credential)
                    void authenticate("/auth/google", {
                      credential: r.credential,
                    });
                }}
                onError={() =>
                  setError(
                    new Error("Google sign-in failed. Please try again."),
                  )
                }
                useOneTap={false}
                text={register ? "signup_with" : "signin_with"}
              />
            </GoogleOAuthProvider>
          </div>
        ) : (
          <p className="google-unavailable">
            Google sign-in will be available when configured.
          </p>
        )}
        <p className="auth-switch">
          {register ? "Already part of the club?" : "New around here?"}{" "}
          <Link
            href={`${register ? "/login" : "/register"}${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`}
          >
            {register ? "Log in" : "Join the game"} <ArrowUpRight size={14} />
          </Link>
        </p>
        {!register && config.data?.demo && (
          <div className="demo-box">
            <strong>Take a look around</strong>
            <p>Choose a demo role, then click “Let’s play”.</p>
            <div>
              {(["player", "owner", "admin"] as Role[]).map((r) => (
                <button
                  key={r}
                  className="button button-outline small"
                  type="button"
                  onClick={() => demo(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
