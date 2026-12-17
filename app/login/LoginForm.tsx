"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset, signIn, signUp, type AuthState } from "../auth/actions";
import AuthCard, { authButton, authInput, Notice } from "../_components/AuthCard";

type Mode = "signin" | "signup" | "reset";

const COPY: Record<Mode, { title: string; subtitle: string; button: string; pending: string }> = {
  signin: {
    title: "Welcome back",
    subtitle: "Sign in to see your family trees.",
    button: "Sign in",
    pending: "Signing in…",
  },
  signup: {
    title: "Create your account",
    subtitle: "Your trees are saved to your account and private to you.",
    button: "Create account",
    pending: "Creating account…",
  },
  reset: {
    title: "Reset your password",
    subtitle: "We'll email you a link to choose a new one.",
    button: "Send reset link",
    pending: "Sending…",
  },
};

export default function LoginForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>("signin");
  const linkFailed = params.get("error") === "link";
  return (
    // Remounting per mode gives each its own action state.
    <ModeForm key={mode} mode={mode} setMode={setMode} next={params.get("next") ?? "/"} linkFailed={linkFailed} />
  );
}

function ModeForm({
  mode,
  setMode,
  next,
  linkFailed,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  next: string;
  linkFailed: boolean;
}) {
  const action = mode === "signin" ? signIn : mode === "signup" ? signUp : requestPasswordReset;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, {});
  const copy = COPY[mode];

  return (
    <AuthCard title={copy.title} subtitle={copy.subtitle}>
      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next} />
        {linkFailed && mode === "signin" && !state.error && !state.message && (
          <Notice tone="error">That link has expired or was already used. Sign in, or ask for a new one.</Notice>
        )}
        {state.error && <Notice tone="error">{state.error}</Notice>}
        {state.message && <Notice tone="info">{state.message}</Notice>}
        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-stone-600">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={state.email}
            autoFocus
            className={authInput}
          />
        </label>
        {mode !== "reset" && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <label htmlFor="password" className="text-[12.5px] font-medium text-stone-600">
                Password
              </label>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => setMode("reset")}
                  className="text-[12px] font-medium text-emerald-800 hover:underline"
                >
                  Forgot it?
                </button>
              )}
            </div>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              aria-describedby={mode === "signup" ? "password-hint" : undefined}
              className={authInput}
            />
            {mode === "signup" && (
              <span id="password-hint" className="text-[12px] text-stone-400">
                At least 8 characters.
              </span>
            )}
          </div>
        )}
        <button type="submit" disabled={pending} className={`${authButton} mt-2`}>
          {pending ? copy.pending : copy.button}
        </button>
      </form>
      <p className="mt-5 text-center text-[13.5px] text-stone-500">
        {mode === "signin" ? (
          <>
            New here?{" "}
            <SwitchLink onClick={() => setMode("signup")}>Create an account</SwitchLink>
          </>
        ) : (
          <>
            {mode === "signup" ? "Already have an account? " : "Remembered it? "}
            <SwitchLink onClick={() => setMode("signin")}>Sign in</SwitchLink>
          </>
        )}
      </p>
    </AuthCard>
  );
}

function SwitchLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="font-medium text-emerald-800 hover:underline">
      {children}
    </button>
  );
}
