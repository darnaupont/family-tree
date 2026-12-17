import type { ChildKind, PartnerStatus, SiblingBond, Tree } from "./types";

/**
 * Generational layout.
 *
 * 1. Split people into connected families (components).
 * 2. Give everyone a generation: parents one row above children, partners on
 *    the same row.
 * 3. Group partners on a row into "units" that are drawn side by side.
 * 4. Order units by a depth-first walk so siblings stay together, then refine
 *    horizontal positions by alternately centring children under parents and
 *    parents over children. Each row is placed with weighted isotonic
 *    regression, which finds the closest non-overlapping positions.
 */

export const CARD_W = 220;
export const CARD_H = 76;
export const PARTNER_GAP = 44;
export const UNIT_GAP = 52;
export const ROW_GAP = 104;
const ROW_H = CARD_H + ROW_GAP;
const COMPONENT_GAP = 160;
const LANE_STEP = 10;

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  gen: number;
  /** People sharing a row key are on the same row of the same family. */
  row: string;
  /** People sharing a unit key are partners drawn side by side. */
  unit: string;
}

export interface PartnerEdge {
  id: string;
  a: string;
  b: string;
  path: string;
  status: PartnerStatus;
  /** Where to draw the heart; null when partners sit on different rows. */
  mid: { x: number; y: number } | null;
}

/** An arc between two siblings on the same row who aren't "close". */
export interface SiblingEdge {
  id: string;
  a: string;
  b: string;
  path: string;
  bond: SiblingBond;
  /** Where to draw the badge. */
  mid: { x: number; y: number };
}

export interface ChildEdge {
  id: string;
  childId: string;
  parentIds: string[];
  path: string;
  /** Parents this person is an adopted or step child of; empty when all biological. */
  kinds: { parentId: string; kind: ChildKind }[];
  /** Where to draw the kind badge, on the drop line just above the child. */
  badge: { x: number; y: number };
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface TreeLayout {
  nodes: Record<string, LayoutNode>;
  partnerEdges: PartnerEdge[];
  childEdges: ChildEdge[];
  siblingEdges: SiblingEdge[];
  bounds: Bounds | null;
  generations: number;
}

interface Graph {
  ids: string[];
  parents: Map<string, string[]>;
  children: Map<string, string[]>;
  partners: Map<string, string[]>;
  status: (a: string, b: string) => PartnerStatus;
  manual: (id: string) => number | undefined;
  cmp: (a: string, b: string) => number;
}

function buildGraph(tree: Tree): Graph {
  const ids = Object.keys(tree.people);
  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  const partnerSets = new Map<string, Set<string>>();
  const birth = new Map<string, string>();
  for (const id of ids) {
    parents.set(id, []);
    children.set(id, []);
    partnerSets.set(id, new Set());
    birth.set(id, tree.people[id].birthDate || "~");
  }
  for (const id of ids) {
    const p = tree.people[id];
    for (const pid of p.parentIds) {
      if (pid === id || !parents.has(pid) || parents.get(id)!.includes(pid)) continue;
      parents.get(id)!.push(pid);
      children.get(pid)!.push(id);
    }
    for (const q of p.partnerIds) {
      if (q === id || !partnerSets.has(q)) continue;
      partnerSets.get(id)!.add(q);
      partnerSets.get(q)!.add(id);
    }
  }
  const cmp = (a: string, b: string) => {
    const x = birth.get(a)!;
    const y = birth.get(b)!;
    return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0;
  };
  for (const list of children.values()) list.sort(cmp);
  const partners = new Map<string, string[]>();
  for (const [k, s] of partnerSets) partners.set(k, [...s].sort(cmp));
  const status = (a: string, b: string): PartnerStatus =>
    tree.people[a]?.partnerStatus[b] ?? tree.people[b]?.partnerStatus[a] ?? "together";
  const manual = (id: string) => tree.people[id]?.order;
  return { ids: [...ids].sort(cmp), parents, children, partners, status, manual, cmp };
}

interface Unit {
  members: string[];
  gen: number;
  x: number;
  width: number;
}

const memberOffset = (i: number) => i * (CARD_W + PARTNER_GAP);

/** Closest positions to `targets` that keep units in order without overlap. */
function placeOrdered(targets: number[], weights: number[], widths: number[]): number[] {
  const n = targets.length;
  const off: number[] = [];
  let acc = 0;
  for (let i = 0; i < n; i++) {
    off.push(acc);
    acc += widths[i] + UNIT_GAP;
  }
  const blocks: { v: number; w: number; n: number }[] = [];
  for (let i = 0; i < n; i++) {
    blocks.push({ v: targets[i] - off[i], w: weights[i], n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2].v > blocks[blocks.length - 1].v) {
      const b = blocks.pop()!;
      const a = blocks.pop()!;
      const w = a.w + b.w;
      blocks.push({ v: (a.v * a.w + b.v * b.w) / w, w, n: a.n + b.n });
    }
  }
  const out: number[] = [];
  let i = 0;
  for (const b of blocks) for (let k = 0; k < b.n; k++, i++) out.push(b.v + off[i]);
  return out;
}

function arrangeCluster(members: string[], g: Graph, order: Map<string, number>): string[] {
  const byOrder = (a: string, b: string) => order.get(a)! - order.get(b)!;
  // Order chosen by dragging wins.
  if (members.every((m) => g.manual(m) !== undefined)) {
    return members.sort((a, b) => g.manual(a)! - g.manual(b)! || byOrder(a, b));
  }
  if (members.length <= 2) return members.sort(byOrder);
  const set = new Set(members);
  const deg = (m: string) => g.partners.get(m)!.filter((q) => set.has(q)).length;
  // A chain of partners (e.g. ex – person – spouse) is drawn in chain order.
  if (members.every((m) => deg(m) <= 2)) {
    // Start from an ex-partner so former partnerships sit on the outside.
    const endedEnd = (m: string) =>
      g.partners.get(m)!.some((q) => set.has(q) && g.status(m, q) !== "together") ? 0 : 1;
    const ends = members
      .filter((m) => deg(m) === 1)
      .sort((a, b) => endedEnd(a) - endedEnd(b) || byOrder(a, b));
    if (ends.length) {
      const out = [ends[0]];
      const seen = new Set(out);
      let cur = ends[0];
      for (; ;) {
        const next = g.partners.get(cur)!.find((q) => set.has(q) && !seen.has(q));
        if (!next) break;
        out.push(next);
        seen.add(next);
        cur = next;
      }
      if (out.length === members.length) return out;
    }
  }
  // Otherwise put the most-partnered person in the middle.
  const hub = [...members].sort((a, b) => deg(b) - deg(a) || byOrder(a, b))[0];
  const rest = members.filter((m) => m !== hub).sort(byOrder);
  const left = rest.slice(0, Math.floor(rest.length / 2));
  return [...left, hub, ...rest.slice(left.length)];
}

function layoutComponent(
  comp: string[],
  g: Graph,
): Map<string, { x: number; gen: number; unit: string }> {
  // --- generations ---
  const gen = new Map<string, number>([[comp[0], 0]]);
  const queue = [comp[0]];
  for (let qi = 0; qi < queue.length; qi++) {
    const id = queue[qi];
    const v = gen.get(id)!;
    const visit = (other: string, value: number) => {
      if (gen.has(other)) return;
      gen.set(other, value);
      queue.push(other);
    };
    for (const p of g.parents.get(id)!) visit(p, v - 1);
    for (const c of g.children.get(id)!) visit(c, v + 1);
    for (const q of g.partners.get(id)!) visit(q, v);
  }
  // Fix conflicts: children always below parents, partners on the same row.
  for (let iter = 0; iter < comp.length + 2; iter++) {
    let changed = false;
    for (const id of comp) {
      for (const p of g.parents.get(id)!) {
        if (gen.get(id)! < gen.get(p)! + 1) {
          gen.set(id, gen.get(p)! + 1);
          changed = true;
        }
      }
      for (const q of g.partners.get(id)!) {
        if (gen.get(q)! < gen.get(id)!) {
          gen.set(q, gen.get(id)!);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  const minGen = Math.min(...comp.map((id) => gen.get(id)!));
  for (const id of comp) gen.set(id, gen.get(id)! - minGen);

  // --- depth-first order keeps siblings and their families together ---
  const order = new Map<string, number>();
  const visit = (id: string) => {
    if (order.has(id)) return;
    order.set(id, order.size);
    for (const q of g.partners.get(id)!) visit(q);
    for (const c of g.children.get(id)!) visit(c);
    for (const p of g.parents.get(id)!) visit(p);
  };
  [...comp].sort((a, b) => gen.get(a)! - gen.get(b)! || g.cmp(a, b)).forEach(visit);

  // --- units: partners on the same row, drawn side by side ---
  const unitOf = new Map<string, { unit: Unit; index: number }>();
  const rows: Unit[][] = [];
  for (const id of [...comp].sort((a, b) => order.get(a)! - order.get(b)!)) {
    if (unitOf.has(id)) continue;
    const gv = gen.get(id)!;
    const cluster = new Set([id]);
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const q of g.partners.get(cur)!) {
        if (gen.get(q) === gv && !cluster.has(q) && !unitOf.has(q)) {
          cluster.add(q);
          stack.push(q);
        }
      }
    }
    const members = arrangeCluster([...cluster], g, order);
    const unit: Unit = {
      members,
      gen: gv,
      x: 0,
      width: members.length * CARD_W + (members.length - 1) * PARTNER_GAP,
    };
    members.forEach((m, index) => unitOf.set(m, { unit, index }));
    (rows[gv] ??= []).push(unit);
  }

  // Units the user has placed by dragging take the slots of placed units, in
  // their chosen order; everyone else keeps the automatic position.
  const keyOf = (u: Unit) => {
    const ks = u.members.map(g.manual).filter((k): k is number => k !== undefined);
    return ks.length ? Math.min(...ks) : undefined;
  };
  for (const row of rows) {
    if (!row) continue;
    const slots = row.flatMap((u, i) => (keyOf(u) === undefined ? [] : [i]));
    const placed = slots.map((i) => row[i]).sort((a, b) => keyOf(a)! - keyOf(b)!);
    slots.forEach((slot, j) => (row[slot] = placed[j]));
  }

  // --- positions ---
  for (const row of rows) {
    let x = 0;
    for (const u of row ?? []) {
      u.x = x;
      x += u.width + UNIT_GAP;
    }
  }
  const center = (id: string) => {
    const { unit, index } = unitOf.get(id)!;
    return unit.x + memberOffset(index) + CARD_W / 2;
  };
  const place = (row: Unit[] | undefined, desire: (u: Unit) => number[]) => {
    if (!row) return;
    const targets: number[] = [];
    const weights: number[] = [];
    for (const u of row) {
      const d = desire(u);
      if (d.length) {
        targets.push(d.reduce((a, b) => a + b, 0) / d.length);
        weights.push(d.length);
      } else {
        targets.push(u.x);
        weights.push(0.05);
      }
    }
    const xs = placeOrdered(targets, weights, row.map((u) => u.width));
    row.forEach((u, i) => (u.x = xs[i]));
  };
  const underParents = (u: Unit) => {
    const out: number[] = [];
    u.members.forEach((m, i) => {
      const ps = g.parents.get(m)!.filter((p) => gen.get(p)! < u.gen);
      if (!ps.length) return;
      const pc = ps.reduce((s, p) => s + center(p), 0) / ps.length;
      out.push(pc - memberOffset(i) - CARD_W / 2);
    });
    return out;
  };
  const overChildren = (u: Unit) => {
    const out: number[] = [];
    u.members.forEach((m, i) => {
      for (const c of g.children.get(m)!) {
        if (gen.get(c)! > u.gen) out.push(center(c) - memberOffset(i) - CARD_W / 2);
      }
    });
    return out;
  };
  const last = rows.length - 1;
  for (let it = 0; it < 8; it++) {
    for (let r = 1; r <= last; r++) place(rows[r], underParents);
    for (let r = last - 1; r >= 0; r--) place(rows[r], overChildren);
  }

  const out = new Map<string, { x: number; gen: number; unit: string }>();
  for (const [id, { unit, index }] of unitOf) {
    out.set(id, { x: unit.x + memberOffset(index), gen: unit.gen, unit: unit.members[0] });
  }
  return out;
}

function elbow(ox: number, oy: number, cx: number, cy: number, busY: number): string {
  if (cy <= oy + 8) return `M${ox},${oy} L${cx},${cy}`;
  const by = Math.min(Math.max(busY, oy + 8), cy - 8);
  const dx = cx - ox;
  if (Math.abs(dx) < 0.5) return `M${ox},${oy} V${cy}`;
  const dir = dx > 0 ? 1 : -1;
  const r = Math.min(14, Math.abs(dx) / 2, by - oy, cy - by);
  return (
    `M${ox},${oy} V${by - r} Q${ox},${by} ${ox + dir * r},${by} ` +
    `H${cx - dir * r} Q${cx},${by} ${cx},${by + r} V${cy}`
  );
}

export function computeLayout(tree: Tree): TreeLayout {
  const g = buildGraph(tree);

  // --- components, biggest first ---
  const seen = new Set<string>();
  const comps: string[][] = [];
  for (const id of g.ids) {
    if (seen.has(id)) continue;
    const comp: string[] = [];
    const stack = [id];
    seen.add(id);
    while (stack.length) {
      const cur = stack.pop()!;
      comp.push(cur);
      for (const n of [...g.parents.get(cur)!, ...g.children.get(cur)!, ...g.partners.get(cur)!]) {
        if (!seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    comps.push(comp.sort(g.cmp));
  }
  comps.sort((a, b) => b.length - a.length);

  const nodes: Record<string, LayoutNode> = {};
  let offsetX = 0;
  let generations = 0;
  comps.forEach((comp, ci) => {
    const placed = layoutComponent(comp, g);
    let minX = Infinity;
    let maxX = -Infinity;
    for (const { x, gen } of placed.values()) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x + CARD_W);
      generations = Math.max(generations, gen + 1);
    }
    for (const [id, { x, gen, unit }] of placed) {
      nodes[id] = {
        id,
        x: Math.round(x - minX + offsetX),
        y: gen * ROW_H,
        gen,
        row: `${ci}:${gen}`,
        unit: `${ci}:${unit}`,
      };
    }
    offsetX += maxX - minX + COMPONENT_GAP;
  });

  // --- partner edges ---
  const adjacent = (l: LayoutNode, r: LayoutNode) =>
    l.y === r.y && Math.abs(r.x - l.x - CARD_W - PARTNER_GAP) < 1;
  const partnerEdges: PartnerEdge[] = [];
  for (const id of g.ids) {
    for (const q of g.partners.get(id)!) {
      if (id > q) continue;
      const [l, r] = nodes[id].x <= nodes[q].x ? [nodes[id], nodes[q]] : [nodes[q], nodes[id]];
      const key = `${id}~${q}`;
      const status = g.status(id, q);
      if (adjacent(l, r)) {
        const y = l.y + CARD_H / 2;
        partnerEdges.push({
          id: key, a: id, b: q, status,
          path: `M${l.x + CARD_W},${y} H${r.x}`,
          mid: { x: l.x + CARD_W + PARTNER_GAP / 2, y },
        });
      } else if (l.y === r.y) {
        const y0 = l.y + CARD_H;
        const lx = l.x + CARD_W / 2;
        const rx = r.x + CARD_W / 2;
        const dip = 30;
        partnerEdges.push({
          id: key, a: id, b: q, status,
          path: `M${lx},${y0} C${lx},${y0 + dip} ${rx},${y0 + dip} ${rx},${y0}`,
          mid: { x: (lx + rx) / 2, y: y0 + dip * 0.75 },
        });
      } else {
        partnerEdges.push({
          id: key, a: id, b: q, status,
          path: `M${l.x + CARD_W / 2},${l.y + CARD_H / 2} L${r.x + CARD_W / 2},${r.y + CARD_H / 2}`,
          mid: null,
        });
      }
    }
  }

  // --- parent → child edges, grouped by the set of parents ---
  interface Family {
    key: string;
    parents: string[];
    children: string[];
    ox: number;
    oy: number;
    lo: number;
    hi: number;
    lane: number;
  }
  const families = new Map<string, Family>();
  for (const id of g.ids) {
    const ps = [...g.parents.get(id)!].sort();
    if (!ps.length) continue;
    const key = ps.join("|");
    if (!families.has(key)) {
      families.set(key, { key, parents: ps, children: [], ox: 0, oy: 0, lo: 0, hi: 0, lane: 0 });
    }
    families.get(key)!.children.push(id);
  }
  const byRow = new Map<number, Family[]>();
  for (const f of families.values()) {
    const ps = f.parents.map((p) => nodes[p]);
    if (ps.length === 2 && ps[0].y === ps[1].y) {
      const [l, r] = ps[0].x <= ps[1].x ? [ps[0], ps[1]] : [ps[1], ps[0]];
      f.ox = (l.x + r.x) / 2 + CARD_W / 2;
      f.oy = adjacent(l, r) ? l.y + CARD_H / 2 : l.y + CARD_H;
    } else {
      const low = ps.reduce((a, b) => (b.y > a.y ? b : a));
      f.ox = low.x + CARD_W / 2;
      f.oy = low.y + CARD_H;
    }
    const xs = f.children.map((c) => nodes[c].x + CARD_W / 2);
    f.lo = Math.min(f.ox, ...xs);
    f.hi = Math.max(f.ox, ...xs);
    const rowY = Math.min(...f.children.map((c) => nodes[c].y));
    if (!byRow.has(rowY)) byRow.set(rowY, []);
    byRow.get(rowY)!.push(f);
  }
  // Families whose horizontal bars would overlap get separate lanes.
  for (const list of byRow.values()) {
    list.sort((a, b) => a.lo - b.lo);
    const laneEnds: number[] = [];
    for (const f of list) {
      let lane = laneEnds.findIndex((end) => end < f.lo - 4);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = f.hi;
      f.lane = lane;
    }
    const shift = ((laneEnds.length - 1) * LANE_STEP) / 2;
    for (const f of list) f.lane = f.lane * LANE_STEP - shift;
  }
  const childEdges: ChildEdge[] = [];
  for (const f of families.values()) {
    for (const c of f.children) {
      const n = nodes[c];
      const bus = n.y - ROW_GAP / 2 + f.lane;
      const kinds = f.parents
        .map((parentId) => ({ parentId, kind: tree.people[c].childKind[parentId] ?? "biological" }))
        .filter((k): k is { parentId: string; kind: ChildKind } => k.kind !== "biological");
      childEdges.push({
        id: `${f.key}>${c}`,
        childId: c,
        parentIds: f.parents,
        path: elbow(f.ox, f.oy, n.x + CARD_W / 2, n.y, bus),
        kinds,
        badge: { x: n.x + CARD_W / 2, y: (bus + n.y) / 2 },
      });
    }
  }

  // --- sibling arcs, above the cards, only for ties that aren't close ---
  const siblingEdges: SiblingEdge[] = [];
  for (const id of g.ids) {
    const p = tree.people[id];
    for (const q of Object.keys(p.siblingBond)) {
      if (id > q || !nodes[q]) continue;
      if (!g.parents.get(id)!.some((x) => g.parents.get(q)!.includes(x))) continue;
      const bond = p.siblingBond[q] ?? tree.people[q].siblingBond[id] ?? "close";
      if (bond === "close") continue;
      const [l, r] = nodes[id].x <= nodes[q].x ? [nodes[id], nodes[q]] : [nodes[q], nodes[id]];
      if (l.y !== r.y) continue;
      // Longer arcs rise higher, so arcs over the same gap don't share a badge spot.
      const between = Object.values(nodes).filter(
        (n) => n.row === l.row && n.x > l.x && n.x < r.x,
      ).length;
      const dip = Math.min(18 + between * 10, ROW_GAP / 2 - 8);
      const x1 = l.x + CARD_W * 0.72;
      const x2 = r.x + CARD_W * 0.28;
      siblingEdges.push({
        id: `${id}~${q}`,
        a: id,
        b: q,
        bond,
        path: `M${x1},${l.y} C${x1},${l.y - dip} ${x2},${l.y - dip} ${x2},${l.y}`,
        mid: { x: (x1 + x2) / 2, y: l.y - dip * 0.75 },
      });
    }
  }

  // --- bounds ---
  const all = Object.values(nodes);
  const bounds = all.length
    ? {
      minX: Math.min(...all.map((n) => n.x)),
      minY: Math.min(...all.map((n) => n.y)),
      maxX: Math.max(...all.map((n) => n.x + CARD_W)),
      maxY: Math.max(...all.map((n) => n.y + CARD_H)),
    }
    : null;

  return { nodes, partnerEdges, childEdges, siblingEdges, bounds, generations };
}
