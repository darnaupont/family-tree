import type { Metadata } from "next";
import { Suspense } from "react";
import { supabaseEnv } from "@/lib/supabase/env";
import SetupNotice from "../_components/SetupNotice";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in · Family Tree" };

export default function LoginPage() {
  if (!supabaseEnv()) return <SetupNotice />;
  return (
    // The form reads ?next and ?error from the URL, which is only known at request time.
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
