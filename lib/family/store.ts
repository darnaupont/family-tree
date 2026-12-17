import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tree } from "./types";

/**
 * A tiny external store for the tree being edited, with undo/redo history in
 * memory. Every change is saved to the database shortly after it's made.
 * Read it with useTreeStore(); change it with commit().
 */

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1200;
const SAVE_DELAY_MS = 700;
const RETRY_MS = 5000;

/**
 * saved: the database has every change. pending: waiting to save.
 * saving: a save is in flight. error: the last save failed and will retry.
 * conflict: the tree changed elsewhere (another tab or device) since it was loaded.
 */
export type SaveStatus = "saved" | "pending" | "saving" | "error" | "conflict";

export interface StoreState {
  id: string;
  tree: Tree;
  past: Tree[];
  future: Tree[];
  save: SaveStatus;
}

let state: StoreState | null = null;
/** The version of the row in the database that the current tree is based on. */
let version = 0;
let dirty = false;
let saving = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let lastCoalesce: { key: string; at: number } | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function setSave(save: SaveStatus) {
  if (!state || state.save === save) return;
  state = { ...state, save };
  emit();
}

function scheduleSave(delay = SAVE_DELAY_MS) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(), delay);
}

function markDirty() {
  dirty = true;
  if (state?.save !== "conflict") {
    setSave(saving ? "saving" : "pending");
    scheduleSave();
  }
}

/** Saves now if anything is unsaved. Resolves once the save settles. */
export async function flush(): Promise<void> {
  clearTimeout(saveTimer);
  if (!state || !dirty || saving || state.save === "conflict") return;
  const { id, tree } = state;
  dirty = false;
  saving = true;
  setSave("saving");
  try {
    const { data, error } = await createClient()
      .from("trees")
      .update({ name: tree.name, people: tree.people, version: version + 1 })
      .eq("id", id)
      .eq("version", version)
      .select("version");
    if (state?.id !== id) return; // another tree was opened meanwhile
    if (error) throw error;
    if (!data.length) {
      // Someone else saved first (or the tree was deleted).
      dirty = true;
      setSave("conflict");
      return;
    }
    version = data[0].version;
  } catch (err) {
    console.warn("Could not save the family tree", err);
    if (state?.id !== id) return;
    dirty = true;
    setSave("error");
    scheduleSave(RETRY_MS);
    return;
  } finally {
    saving = false;
  }
  if (dirty) await flush();
  else setSave("saved");
}

/** After a conflict: overwrite the database with this tab's version. */
export async function keepMine(): Promise<void> {
  if (!state) return;
  const { id } = state;
  const { data, error } = await createClient().from("trees").select("version").eq("id", id).maybeSingle();
  if (state?.id !== id) return;
  if (error || !data) {
    setSave("error");
    return;
  }
  version = data.version;
  dirty = true;
  setSave("pending");
  await flush();
}

function onBeforeUnload(e: BeforeUnloadEvent) {
  if (!dirty && !saving) return;
  void flush();
  e.preventDefault(); // asks the browser to confirm leaving with unsaved changes
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("beforeunload", onBeforeUnload);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("beforeunload", onBeforeUnload);
      void flush(); // leaving the editor: save what's left right away
    }
  };
}

/**
 * The tree `id`, starting from what the server loaded. Null during server
 * rendering. Local edits survive navigating away and back, unless the
 * database has a newer version by then.
 */
export function useTreeStore(id: string, initial: Tree, initialVersion: number): StoreState | null {
  const getSnapshot = () => {
    if (!state || state.id !== id || (initialVersion > version && !dirty && !saving)) {
      clearTimeout(saveTimer);
      state = { id, tree: initial, past: [], future: [], save: "saved" };
      version = initialVersion;
      dirty = false;
      lastCoalesce = null;
    }
    return state;
  };
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

function current(): StoreState {
  if (!state) throw new Error("No family tree is open");
  return state;
}

/**
 * Applies a change. Changes sharing a coalesceKey within a short window
 * (e.g. typing in one field) collapse into a single undo step.
 */
export function commit(updater: (tree: Tree) => Tree, coalesceKey?: string) {
  const cur = current();
  const next = updater(cur.tree);
  if (next === cur.tree) return;
  const now = Date.now();
  const merge =
    coalesceKey !== undefined &&
    lastCoalesce?.key === coalesceKey &&
    now - lastCoalesce.at < COALESCE_MS;
  lastCoalesce = coalesceKey ? { key: coalesceKey, at: now } : null;
  state = {
    ...cur,
    tree: next,
    past: merge ? cur.past : [...cur.past, cur.tree].slice(-HISTORY_LIMIT),
    future: [],
  };
  markDirty();
  emit();
}

export function undo() {
  const cur = current();
  const prev = cur.past.at(-1);
  if (!prev) return;
  state = { ...cur, tree: prev, past: cur.past.slice(0, -1), future: [cur.tree, ...cur.future] };
  lastCoalesce = null;
  markDirty();
  emit();
}

export function redo() {
  const cur = current();
  const [next, ...rest] = cur.future;
  if (!next) return;
  state = { ...cur, tree: next, past: [...cur.past, cur.tree], future: rest };
  lastCoalesce = null;
  markDirty();
  emit();
}
