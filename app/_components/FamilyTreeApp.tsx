"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { computeLayout } from "@/lib/family/layout";
import { sampleTree } from "@/lib/family/sample";
import { commit, flush, keepMine, redo, undo, useTreeStore, type SaveStatus } from "@/lib/family/store";
import * as T from "@/lib/family/tree";
import type { Tree } from "@/lib/family/types";
import { signOut } from "../auth/actions";
import EmptyState from "./EmptyState";
import PersonPanel, { type RelativeKind } from "./PersonPanel";
import TreeCanvas, { PANEL_SPACE } from "./TreeCanvas";
import Toolbar from "./Toolbar";

export default function FamilyTreeApp({
  treeId,
  initialTree,
  version,
  email,
}: {
  treeId: string;
  initialTree: Tree;
  version: number;
  email: string;
}) {
  const store = useTreeStore(treeId, initialTree, version);
  if (!store) return <LoadingShell />;
  return (
    <FamilyTreeEditor
      tree={store.tree}
      canUndo={store.past.length > 0}
      canRedo={store.future.length > 0}
      save={store.save}
      email={email}
    />
  );
}

function FamilyTreeEditor({
  tree,
  canUndo,
  canRedo,
  save,
  email,
}: {
  tree: Tree;
  canUndo: boolean;
  canRedo: boolean;
  save: SaveStatus;
  email: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string; n: number } | null>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const nonce = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const layout = useMemo(() => computeLayout(tree), [tree]);
  const people = useMemo(() => Object.values(tree.people), [tree]);
  const selectedId = selected && tree.people[selected] ? selected : null;
  const person = selectedId ? tree.people[selectedId] : null;

  const notify = (msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  };

  const select = (id: string | null, focus = false) => {
    setSelected(id);
    setFreshId(null);
    if (id && focus) setFocusRequest({ id, n: ++nonce.current });
  };

  const addPerson = () => {
    const id = T.newId();
    commit((t) => T.addPerson(t, T.blankPerson(id)));
    setSelected(id);
    setFreshId(id);
    setFocusRequest({ id, n: ++nonce.current });
  };

  const addRelative = (kind: RelativeKind, baseId: string, coParentId?: string) => {
    const id = T.newId();
    commit((t) => {
      const base = t.people[baseId];
      if (!base) return t;
      switch (kind) {
        case "parent": {
          const existing = T.parentsOf(t, baseId);
          if (existing.length >= 2) return t;
          const other = existing[0];
          const gender = other ? T.oppositeGender(other.gender) : "male";
          // The child's first surname comes from the father, the second from the mother.
          const lastName =
            gender === "male" ? base.lastName : gender === "female" ? base.secondLastName : "";
          const next = T.addPerson(t, T.blankPerson(id, { gender, lastName }));
          return T.linkParent(next, baseId, id); // also partners the two parents
        }
        case "partner":
          return T.linkPartners(
            T.addPerson(t, T.blankPerson(id, { gender: T.oppositeGender(base.gender) })),
            baseId,
            id,
          );
        case "child": {
          const co = coParentId ? t.people[coParentId] : undefined;
          let next = T.addPerson(
            t,
            T.blankPerson(id, T.surnamesFromParents(co ? [base, co] : [base])),
          );
          next = T.linkParent(next, id, baseId);
          return coParentId ? T.linkParent(next, id, coParentId) : next;
        }
        case "sibling": {
          const next = T.addPerson(
            t,
            T.blankPerson(id, { lastName: base.lastName, secondLastName: base.secondLastName }),
          );
          // With no parents yet, a blank shared parent is created so they count as siblings.
          return T.linkSiblings(next, baseId, id, T.newId());
        }
      }
    });
    setSelected(id);
    setFreshId(id);
    setFocusRequest({ id, n: ++nonce.current });
  };

  const loadSample = () => {
    if (people.length && !window.confirm("Replace the current tree with the example family? You can undo this.")) return;
    commit(() => sampleTree());
    select(null);
    setFitRequest((n) => n + 1);
  };

  const clearTree = () => {
    if (!people.length) return;
    if (!window.confirm("Remove everyone from this tree? You can undo this.")) return;
    commit(() => T.emptyTree());
    select(null);
  };

  const exportTree = () => {
    const blob = new Blob([JSON.stringify(tree, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tree.name.trim().replace(/[^\w-]+/g, "-").toLowerCase() || "family-tree"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importTree = async (file: File) => {
    try {
      const next = T.normalizeTree(JSON.parse(await file.text()));
      commit(() => next);
      select(null);
      setFitRequest((n) => n + 1);
      const n = Object.keys(next.people).length;
      notify(`Imported ${n} ${n === 1 ? "person" : "people"} from ${file.name}`);
    } catch {
      notify("That file isn't a family tree export.");
    }
  };

  // Keyboard: undo/redo, Escape to close the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = Boolean(t.closest("input, textarea, select, [contenteditable]"));
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
      } else if (e.key === "Escape") {
        if (typing) t.blur();
        else setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <TreeCanvas
        tree={tree}
        layout={layout}
        selectedId={selectedId}
        rightInset={person ? PANEL_SPACE : 0}
        fitRequest={fitRequest}
        focusRequest={focusRequest}
        onSelect={(id) => select(id)}
        onReorder={(order) => commit((t) => T.setRowOrder(t, order))}
      />

      {people.length === 0 && <EmptyState onAdd={addPerson} onSample={loadSample} />}

      <Toolbar
        name={tree.name}
        people={people}
        generations={layout.generations}
        canUndo={canUndo}
        canRedo={canRedo}
        save={save}
        email={email}
        onSignOut={async () => {
          await flush();
          await signOut();
        }}
        onRename={(name) => commit((t) => ({ ...t, name }), "tree-name")}
        onUndo={undo}
        onRedo={redo}
        onFit={() => setFitRequest((n) => n + 1)}
        onExport={exportTree}
        onImport={importTree}
        onSample={loadSample}
        onClear={clearTree}
        canResetOrder={T.hasRowOrder(tree)}
        onResetOrder={() => {
          commit((t) => T.clearRowOrder(t));
          notify("Back to the automatic arrangement.");
        }}
        onAdd={addPerson}
        onPick={(id) => select(id, true)}
      />

      {person && (
        <aside className="panel-in absolute bottom-3 right-3 top-[84px] z-20 w-[calc(100%-1.5rem)] overflow-hidden rounded-[28px] border border-stone-200/80 bg-white/95 shadow-[0_30px_70px_-28px_rgba(60,45,30,0.45)] backdrop-blur-xl sm:w-[400px]">
          <PersonPanel
            key={person.id}
            tree={tree}
            person={person}
            autoFocusName={freshId === person.id}
            onClose={() => select(null)}
            onSelect={(id) => select(id, true)}
            onAddRelative={(kind, co) => addRelative(kind, person.id, co)}
            onDelete={() => {
              const name = T.fullName(person);
              commit((t) => T.removePerson(t, person.id));
              select(null);
              notify(`Deleted ${name}. Press ⌘Z to undo.`);
            }}
          />
        </aside>
      )}

      {save === "conflict" && (
        <div
          role="alert"
          className="pop-in absolute left-1/2 top-[84px] z-40 flex w-[min(560px,calc(100%-1.5rem))] -translate-x-1/2 flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-xl sm:flex-row sm:items-center"
        >
          <p className="flex-1 text-[13.5px] leading-snug text-amber-900">
            This tree was changed in another tab or device, so your latest edits here haven&apos;t been saved.
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl px-3 py-2 text-[13px] font-medium text-amber-900 hover:bg-amber-100"
            >
              Load theirs
            </button>
            <button
              type="button"
              onClick={() => void keepMine()}
              className="rounded-xl bg-amber-900 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-amber-800"
            >
              Keep mine
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="pop-in pointer-events-none absolute bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2.5 text-[13px] font-medium text-white shadow-xl">
          {toast}
        </div>
      )}

      {people.length > 0 && !person && (
        <p className="pointer-events-none absolute bottom-5 right-5 z-10 hidden text-[12px] text-stone-400 lg:block">
          Drag a person sideways to reorder · ⌘/Ctrl + scroll to zoom · Double-click to centre
        </p>
      )}
    </main>
  );
}

export function LoadingShell() {
  return (
    <main className="canvas-bg flex h-dvh w-full items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-800" />
    </main>
  );
}
