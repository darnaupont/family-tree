import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTree, requireUser } from "@/lib/server/session";
import FamilyTreeApp, { LoadingShell } from "../../_components/FamilyTreeApp";

// Depends on the signed-in user's own data, so it can't be prefetched as an
// instant shell; skip Next's instant-navigation validation for it.
export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TreePage({ params }: PageProps<"/trees/[id]">) {
  return (
    <Suspense fallback={<LoadingShell />}>
      <TreeEditor params={params} />
    </Suspense>
  );
}

async function TreeEditor({ params }: { params: PageProps<"/trees/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser(`/trees/${id}`);
  const found = await getTree(id);
  if (!found) notFound();
  return <FamilyTreeApp treeId={id} initialTree={found.tree} version={found.version} email={user.email} />;
}
