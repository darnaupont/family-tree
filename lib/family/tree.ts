import type { Gender, PartnerStatus, Person, Tree } from "./types";

// ---------- construction ----------

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function blankPerson(id: string, patch: Partial<Person> = {}): Person {
  return {
    id,
    firstName: "",
    lastName: "",
    secondLastName: "",
    gender: "male",
    birthDate: "",
    deathDate: "",
    birthPlace: "",
    notes: "",
    photo: "",
    parentIds: [],
    partnerIds: [],
    partnerStatus: {},
    ...patch,
  };
}

export const emptyTree = (): Tree => ({ name: "Our Family", people: {} });

// ---------- display helpers ----------

export function fullName(p: Person): string {
  const n = [p.firstName.trim(), surnames(p)].filter(Boolean).join(" ");
  return n || "Unnamed";
}

/** Both surnames, father's first: "García López". */
export function surnames(p: Person): string {
  return [p.lastName.trim(), p.secondLastName.trim()].filter(Boolean).join(" ");
}

/**
 * Surnames a child gets from their parents: the father's first surname,
 * then the mother's first surname.
 */
export function surnamesFromParents(parents: Person[]): Pick<Person, "lastName" | "secondLastName"> {
  const male = parents.find((p) => p.gender === "male");
  const female = parents.find((p) => p.gender === "female");
  const others = parents.filter((p) => p !== male && p !== female);
  const father = male ?? (female && parents.length === 1 ? undefined : others.shift());
  const mother = female ?? others.shift();
  return { lastName: father?.lastName ?? "", secondLastName: mother?.lastName ?? "" };
}

export function initials(p: Person): string {
  const a = p.firstName.trim()[0] ?? "";
  const b = p.lastName.trim()[0] ?? "";
  return (a + b).toUpperCase() || "?";
}

export function yearOf(date: string): string {
  const m = /^\s*(\d{3,4})/.exec(date);
  return m ? m[1] : "";
}

export function lifespan(p: Person): string {
  const b = yearOf(p.birthDate);
  const d = yearOf(p.deathDate);
  if (d || p.deathDate.trim()) return `${b || "?"} – ${d || "?"}`;
  if (b) return `Born ${b}`;
  return "";
}

export const isDeceased = (p: Person) => p.deathDate.trim() !== "";

export function byBirth(a: Person, b: Person): number {
  // "~" sorts after digits, so unknown dates go last.
  const x = a.birthDate || "~";
  const y = b.birthDate || "~";
  return x < y ? -1 : x > y ? 1 : 0;
}

export function oppositeGender(g: Gender): Gender {
  return g === "male" ? "female" : "male";
}

// ---------- queries ----------

const lookup = (tree: Tree, ids: string[]) =>
  ids.map((i) => tree.people[i]).filter((p): p is Person => Boolean(p));

export const parentsOf = (tree: Tree, id: string) =>
  lookup(tree, tree.people[id]?.parentIds ?? []);

export const partnersOf = (tree: Tree, id: string) =>
  lookup(tree, tree.people[id]?.partnerIds ?? []).sort(byBirth);

export const partnerStatus = (p: Person, partnerId: string): PartnerStatus =>
  p.partnerStatus[partnerId] ?? "together";

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const next = { ...record };
  delete next[key];
  return next;
}

export const childrenOf = (tree: Tree, id: string) =>
  Object.values(tree.people)
    .filter((p) => p.parentIds.includes(id))
    .sort(byBirth);

export function siblingsOf(tree: Tree, id: string): Person[] {
  const me = tree.people[id];
  if (!me || me.parentIds.length === 0) return [];
  return Object.values(tree.people)
    .filter((o) => o.id !== id && o.parentIds.some((p) => me.parentIds.includes(p)))
    .sort(byBirth);
}

export function ancestorsOf(tree: Tree, id: string): Set<string> {
  const out = new Set<string>();
  const stack = [...(tree.people[id]?.parentIds ?? [])];
  while (stack.length) {
    const cur = stack.pop()!;
    if (out.has(cur) || !tree.people[cur]) continue;
    out.add(cur);
    stack.push(...tree.people[cur].parentIds);
  }
  return out;
}

export function descendantsOf(tree: Tree, id: string): Set<string> {
  const kids = new Map<string, string[]>();
  for (const p of Object.values(tree.people)) {
    for (const pid of p.parentIds) {
      if (!kids.has(pid)) kids.set(pid, []);
      kids.get(pid)!.push(p.id);
    }
  }
  const out = new Set<string>();
  const stack = [...(kids.get(id) ?? [])];
  while (stack.length) {
    const cur = stack.pop()!;
    if (out.has(cur)) continue;
    out.add(cur);
    stack.push(...(kids.get(cur) ?? []));
  }
  return out;
}

// ---------- mutations (pure: each returns a new tree) ----------

function put(tree: Tree, ...people: Person[]): Tree {
  const next = { ...tree.people };
  for (const p of people) next[p.id] = p;
  return { ...tree, people: next };
}

export const addPerson = (tree: Tree, p: Person) => put(tree, p);

export function updatePerson(tree: Tree, id: string, patch: Partial<Person>): Tree {
  const p = tree.people[id];
  return p ? put(tree, { ...p, ...patch, id }) : tree;
}

export function removePerson(tree: Tree, id: string): Tree {
  if (!tree.people[id]) return tree;
  const people: Record<string, Person> = {};
  for (const p of Object.values(tree.people)) {
    if (p.id === id) continue;
    people[p.id] =
      p.parentIds.includes(id) || p.partnerIds.includes(id)
        ? {
            ...p,
            parentIds: p.parentIds.filter((x) => x !== id),
            partnerIds: p.partnerIds.filter((x) => x !== id),
            partnerStatus: without(p.partnerStatus, id),
          }
        : p;
  }
  return { ...tree, people };
}

/** Returns an error message, or null when the link is allowed. */
export function canLinkParent(tree: Tree, childId: string, parentId: string): string | null {
  const child = tree.people[childId];
  if (!child || !tree.people[parentId]) return "Person not found.";
  if (childId === parentId) return "A person can't be their own parent.";
  if (child.parentIds.includes(parentId)) return "They're already linked as parent and child.";
  if (child.parentIds.length >= 2) return `${fullName(child)} already has two parents.`;
  if (descendantsOf(tree, childId).has(parentId))
    return "That would make someone their own ancestor.";
  return null;
}

/** A child's two parents are always a couple, so this also partners them if needed. */
export function linkParent(tree: Tree, childId: string, parentId: string): Tree {
  if (canLinkParent(tree, childId, parentId)) return tree;
  const c = tree.people[childId];
  const next = put(tree, { ...c, parentIds: [...c.parentIds, parentId] });
  const other = c.parentIds[0];
  return other ? linkPartners(next, other, parentId) : next;
}

export function unlinkParent(tree: Tree, childId: string, parentId: string): Tree {
  const c = tree.people[childId];
  if (!c) return tree;
  return put(tree, { ...c, parentIds: c.parentIds.filter((x) => x !== parentId) });
}

export function canLinkPartners(tree: Tree, a: string, b: string): string | null {
  const A = tree.people[a];
  if (!A || !tree.people[b]) return "Person not found.";
  if (a === b) return "A person can't partner with themselves.";
  if (A.partnerIds.includes(b)) return "They're already partners.";
  return null;
}

export function linkPartners(tree: Tree, a: string, b: string): Tree {
  if (canLinkPartners(tree, a, b)) return tree;
  const A = tree.people[a];
  const B = tree.people[b];
  return put(
    tree,
    { ...A, partnerIds: [...A.partnerIds, b] },
    { ...B, partnerIds: [...B.partnerIds, a] },
  );
}

export function unlinkPartners(tree: Tree, a: string, b: string): Tree {
  const A = tree.people[a];
  const B = tree.people[b];
  if (!A || !B) return tree;
  return put(
    tree,
    { ...A, partnerIds: A.partnerIds.filter((x) => x !== b), partnerStatus: without(A.partnerStatus, b) },
    { ...B, partnerIds: B.partnerIds.filter((x) => x !== a), partnerStatus: without(B.partnerStatus, a) },
  );
}

export function setPartnerStatus(tree: Tree, a: string, b: string, status: PartnerStatus): Tree {
  const A = tree.people[a];
  const B = tree.people[b];
  if (!A || !B || !A.partnerIds.includes(b)) return tree;
  const set = (rec: Record<string, PartnerStatus>, key: string) =>
    status === "together" ? without(rec, key) : { ...rec, [key]: status };
  return put(
    tree,
    { ...A, partnerStatus: set(A.partnerStatus, b) },
    { ...B, partnerStatus: set(B.partnerStatus, a) },
  );
}

/** Saves a row's left-to-right order, as chosen by dragging. */
export function setRowOrder(tree: Tree, ids: string[]): Tree {
  const people: Person[] = [];
  ids.forEach((id, i) => {
    if (tree.people[id]) people.push({ ...tree.people[id], order: i });
  });
  return put(tree, ...people);
}

/** Forgets every dragged order, going back to the automatic arrangement. */
export function clearRowOrder(tree: Tree): Tree {
  const people: Record<string, Person> = {};
  for (const p of Object.values(tree.people)) {
    if (p.order === undefined) people[p.id] = p;
    else {
      const rest = { ...p };
      delete rest.order;
      people[p.id] = rest;
    }
  }
  return { ...tree, people };
}

export const hasRowOrder = (tree: Tree) =>
  Object.values(tree.people).some((p) => p.order !== undefined);

// ---------- import / validation ----------

/** Turns untrusted JSON into a consistent tree. Throws if it isn't one. */
export function normalizeTree(raw: unknown): Tree {
  if (!raw || typeof raw !== "object") throw new Error("Not a family tree file.");
  const obj = raw as Record<string, unknown>;
  const src = obj.people;
  const list: unknown[] = Array.isArray(src)
    ? src
    : src && typeof src === "object"
      ? Object.values(src)
      : [];
  if (!Array.isArray(src) && (!src || typeof src !== "object"))
    throw new Error("Not a family tree file.");

  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const strs = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

  const statuses = (v: unknown) => {
    const out: Record<string, PartnerStatus> = {};
    if (v && typeof v === "object") {
      for (const [k, s] of Object.entries(v)) if (s === "separated" || s === "divorced") out[k] = s;
    }
    return out;
  };

  const people: Record<string, Person> = {};
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const id = str(r.id);
    if (!id) continue;
    const g = r.gender;
    people[id] = {
      id,
      firstName: str(r.firstName),
      lastName: str(r.lastName),
      secondLastName: str(r.secondLastName),
      // Older trees could say "other"; only male and female exist now.
      gender: g === "female" ? "female" : "male",
      birthDate: str(r.birthDate),
      deathDate: str(r.deathDate),
      birthPlace: str(r.birthPlace),
      notes: str(r.notes),
      photo: str(r.photo).startsWith("data:image/") ? str(r.photo) : "",
      parentIds: strs(r.parentIds),
      partnerIds: strs(r.partnerIds),
      partnerStatus: statuses(r.partnerStatus),
      ...(typeof r.order === "number" && Number.isFinite(r.order) ? { order: r.order } : {}),
    };
  }
  for (const p of Object.values(people)) {
    p.parentIds = [...new Set(p.parentIds.filter((x) => x in people && x !== p.id))].slice(0, 2);
    p.partnerIds = [...new Set(p.partnerIds.filter((x) => x in people && x !== p.id))];
  }
  for (const p of Object.values(people)) {
    for (const q of p.partnerIds) {
      if (!people[q].partnerIds.includes(p.id)) people[q].partnerIds.push(p.id);
    }
  }
  // A child's two parents are a couple.
  for (const p of Object.values(people)) {
    const [a, b] = p.parentIds;
    if (!b || people[a].partnerIds.includes(b)) continue;
    people[a].partnerIds.push(b);
    people[b].partnerIds.push(a);
  }
  // Keep only statuses for real partners, and make them symmetric.
  for (const p of Object.values(people)) {
    for (const k of Object.keys(p.partnerStatus)) {
      if (!p.partnerIds.includes(k)) delete p.partnerStatus[k];
    }
  }
  for (const p of Object.values(people)) {
    for (const [q, s] of Object.entries(p.partnerStatus)) people[q].partnerStatus[p.id] ??= s;
  }
  const name = typeof obj.name === "string" && obj.name.trim() ? obj.name : "Our Family";
  return { name, people };
}
