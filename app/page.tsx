import { Suspense } from "react";
import { listTrees, requireUser } from "@/lib/server/session";
import { supabaseEnv } from "@/lib/supabase/env";
import SetupNotice from "./_components/SetupNotice";
import TreeList from "./_components/TreeList";

// Depends on the signed-in user's own data, so it can't be prefetched as an
// instant shell; skip Next's instant-navigation validation for it.
export const instant = false;

export default function Home() {
  if (!supabaseEnv()) return <SetupNotice />;
  return (
    <Suspense fallback={<Loading />}>
      <TreesHome />
    </Suspense>
  );
}

async function TreesHome() {
  const user = await requireUser();
  const trees = await listTrees();
  return <TreeList email={user.email} trees={trees} />;
}

function Loading() {
  return (
    <main className="canvas-bg flex h-dvh w-full items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-800" />
    </main>
  );
}
