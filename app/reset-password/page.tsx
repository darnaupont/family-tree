import type { Metadata } from "next";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "New password · Family Tree" };

/** Reached from the password-reset email, which signs the user in first. */
export default function ResetPasswordPage() {
  return <ResetForm />;
}
