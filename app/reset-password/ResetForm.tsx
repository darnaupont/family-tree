"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "../auth/actions";
import AuthCard, { authButton, authInput, Notice } from "../_components/AuthCard";

export default function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  return (
    <AuthCard title="Choose a new password" subtitle="You'll stay signed in on this device.">
      <form action={action} className="flex flex-col gap-3">
        {state.error && <Notice tone="error">{state.error}</Notice>}
        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-stone-600">New password</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" autoFocus className={authInput} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-stone-600">Repeat it</span>
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={authInput} />
        </label>
        <button type="submit" disabled={pending} className={`${authButton} mt-2`}>
          {pending ? "Saving…" : "Save password"}
        </button>
      </form>
    </AuthCard>
  );
}
