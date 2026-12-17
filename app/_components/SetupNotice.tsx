import AuthCard from "./AuthCard";

/** Shown instead of the app until the Supabase environment variables are set. */
export default function SetupNotice() {
  return (
    <AuthCard title="Connect a database" subtitle="This app saves trees in Supabase. Two quick steps:">
      <ol className="list-decimal space-y-3 pl-5 text-[14px] leading-relaxed text-stone-600">
        <li>
          Run <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[12.5px]">supabase/migrations/…_trees.sql</code> in
          your Supabase project&apos;s SQL editor.
        </li>
        <li>
          Copy <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[12.5px]">.env.example</code> to{" "}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-[12.5px]">.env.local</code>, fill in the project URL
          and publishable key, then restart the server.
        </li>
      </ol>
    </AuthCard>
  );
}
