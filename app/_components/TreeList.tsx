"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { emptyTree, normalizeTree } from "@/lib/family/tree";
import type { Tree } from "@/lib/family/types";
import type { TreeSummary } from "@/lib/server/session";
import { createClient } from "@/lib/supabase/client";
import { signOut } from "../auth/actions";
import { LogOutIcon, PlusIcon, TrashIcon, TreeIcon, UploadIcon } from "./icons";

/** Where the app kept the tree before accounts existed. */
const LOCAL_KEY = "family-tree:v1";
const LOCAL_IMPORTED_KEY = "family-tree:v1:imported";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default function TreeList({ email, trees }: { email: string; trees: TreeSummary[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const local = useLocalTree();

  const create = async (tree: Tree, key: string) => {
    setBusy(key);
    setError(null);
    const { data, error } = await createClient()
      .from("trees")
      .insert({ name: tree.name, people: tree.people })
      .select("id")
      .single();
    if (error) {
      setBusy(null);
      setError(`Couldn't create the tree: ${error.message}`);
      return false;
    }
    router.push(`/trees/${data.id}`);
    return true;
  };

  const remove = async (t: TreeSummary) => {
    if (!window.confirm(`Delete “${t.name || "Untitled tree"}” and everyone in it? This can't be undone.`)) return;
    setBusy(t.id);
    setError(null);
    const { error } = await createClient().from("trees").delete().eq("id", t.id);
    setBusy(null);
    if (error) setError(`Couldn't delete the tree: ${error.message}`);
    else router.refresh();
  };

  const importLocal = async () => {
    if (!local) return;
    if (await create(local, "local")) markLocalHandled("imported");
  };

  return (
    <main className="canvas-bg min-h-dvh w-full">
      <header className="mx-auto flex max-w-5xl items-center gap-3 px-5 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-emerald-50 shadow-inner">
          <TreeIcon width={20} height={20} />
        </div>
        <span className="font-serif text-[20px] text-stone-900">Family Tree</span>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden truncate text-[13px] text-stone-500 sm:block">{email}</span>
          <form action={signOut}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white/90 px-3 py-2 text-[13px] font-medium text-stone-600 transition hover:bg-white hover:text-stone-900"
            >
              <LogOutIcon width={16} height={16} />
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-16 pt-12">
        <h1 className="font-serif text-[34px] leading-tight text-stone-900">Your family trees</h1>
        <p className="mt-1 text-[15px] text-stone-500">Private to your account and saved as you edit.</p>

        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-[13.5px] text-red-700">{error}</p>}

        {local && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-[14px] text-amber-900">
              This browser has <strong>{local.name || "a tree"}</strong> ({Object.keys(local.people).length} people)
              from before you had an account. Add it to your trees?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => markLocalHandled("dismissed")}
                className="rounded-xl px-3 py-2 text-[13px] font-medium text-amber-900/70 hover:bg-amber-100"
              >
                Not now
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={importLocal}
                className="flex items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-amber-800 disabled:opacity-60"
              >
                <UploadIcon width={15} height={15} />
                {busy === "local" ? "Adding…" : "Add it"}
              </button>
            </div>
          </div>
        )}

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => create(emptyTree(), "new")}
              className="flex h-full min-h-[148px] w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-stone-300 bg-white/50 text-stone-500 transition hover:border-emerald-700 hover:bg-white hover:text-emerald-900 disabled:opacity-60"
            >
              <PlusIcon width={22} height={22} />
              <span className="text-[14px] font-medium">{busy === "new" ? "Creating…" : "New family tree"}</span>
            </button>
          </li>
          {trees.map((t) => (
            <li key={t.id} className="group relative">
              <Link
                href={`/trees/${t.id}`}
                className="flex h-full min-h-[148px] flex-col rounded-[22px] border border-stone-200/80 bg-white/90 p-5 shadow-[0_8px_30px_-14px_rgba(60,45,30,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(60,45,30,0.45)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                  <TreeIcon width={18} height={18} />
                </span>
                <span className="mt-4 truncate pr-8 font-serif text-[20px] text-stone-900">{t.name || "Untitled tree"}</span>
                <span className="mt-auto pt-1 text-[12.5px] text-stone-500">
                  {t.personCount} {t.personCount === 1 ? "person" : "people"} · Edited {dateFmt.format(new Date(t.updatedAt))}
                </span>
              </Link>
              <button
                type="button"
                title="Delete tree"
                aria-label={`Delete ${t.name || "Untitled tree"}`}
                disabled={busy !== null}
                onClick={() => remove(t)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

const LOCAL_CHANGE_EVENT = "family-tree:local-change";

/** Hides the offer to import the browser's tree. */
function markLocalHandled(value: "imported" | "dismissed") {
  window.localStorage.setItem(LOCAL_IMPORTED_KEY, value);
  // The "storage" event only reaches other tabs, so tell this one too.
  window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
}

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LOCAL_CHANGE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LOCAL_CHANGE_EVENT, cb);
  };
}

/** The tree saved in this browser by the pre-account version of the app, if it hasn't been imported. */
function useLocalTree(): Tree | null {
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => (window.localStorage.getItem(LOCAL_IMPORTED_KEY) ? null : window.localStorage.getItem(LOCAL_KEY)),
    () => null,
  );
  return useMemo(() => {
    if (!raw) return null;
    try {
      const tree = normalizeTree(JSON.parse(raw));
      return Object.keys(tree.people).length ? tree : null;
    } catch {
      return null;
    }
  }, [raw]);
}
