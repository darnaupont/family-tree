import { useSyncExternalStore } from "react";
import { emptyTree, normalizeTree } from "./tree";
import type { Tree } from "./types";

/**
 * A tiny external store: the tree lives in localStorage, with undo/redo
 * history in memory. Read it with useTreeStore(); change it with commit().
 */

const STORAGE_KEY = "family-tree:v1";
const HISTORY_LIMIT = 100;
const COALESCE_MS = 1200;

export interface StoreState {
  tree: Tree;
  past: Tree[];
  future: Tree[];
}

let state: StoreState | null = null;
let lastCoalesce: { key: string; at: number } | null = null;
const listeners = new Set<() => void>();

function readStorage(): Tree {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeTree(JSON.parse(raw));
  } catch (err) {
    console.warn("Could not read the saved family tree", err);
  }
  return emptyTree();
}

function writeStorage(tree: Tree) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
  } catch (err) {
    console.warn("Could not save the family tree", err);
  }
}

function emit() {
  for (const l of listeners) l();
}

function onStorage(e: StorageEvent) {
  // Another tab changed the tree.
  if (e.key !== STORAGE_KEY) return;
  state = { tree: readStorage(), past: [], future: [] };
  emit();
}

function getSnapshot(): StoreState {
  if (state === null) state = { tree: readStorage(), past: [], future: [] };
  return state;
}

function getServerSnapshot(): StoreState | null {
  return null;
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Null during server rendering, before the saved tree can be read. */
export function useTreeStore(): StoreState | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Applies a change. Changes sharing a coalesceKey within a short window
 * (e.g. typing in one field) collapse into a single undo step.
 */
export function commit(updater: (tree: Tree) => Tree, coalesceKey?: string) {
  const cur = getSnapshot();
  const next = updater(cur.tree);
  if (next === cur.tree) return;
  const now = Date.now();
  const merge =
    coalesceKey !== undefined &&
    lastCoalesce?.key === coalesceKey &&
    now - lastCoalesce.at < COALESCE_MS;
  lastCoalesce = coalesceKey ? { key: coalesceKey, at: now } : null;
  state = {
    tree: next,
    past: merge ? cur.past : [...cur.past, cur.tree].slice(-HISTORY_LIMIT),
    future: [],
  };
  writeStorage(next);
  emit();
}

export function undo() {
  const cur = getSnapshot();
  const prev = cur.past.at(-1);
  if (!prev) return;
  state = { tree: prev, past: cur.past.slice(0, -1), future: [cur.tree, ...cur.future] };
  lastCoalesce = null;
  writeStorage(prev);
  emit();
}

export function redo() {
  const cur = getSnapshot();
  const [next, ...rest] = cur.future;
  if (!next) return;
  state = { tree: next, past: [...cur.past, cur.tree], future: rest };
  lastCoalesce = null;
  writeStorage(next);
  emit();
}
