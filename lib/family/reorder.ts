import { CARD_W, PARTNER_GAP, UNIT_GAP, type TreeLayout } from "./layout";

export interface RowMove {
  /** Everyone on the row, left to right, after the move. */
  order: string[];
  /** Where to draw the drop marker, in tree coordinates. */
  hintX: number;
  y: number;
}

/**
 * Works out where a card dragged along its row would land.
 *
 * Dropped inside its own partner group, the person swaps places within it.
 * Dropped anywhere else, the whole group moves, so partners stay together.
 * Returns null when nothing would change.
 */
export function planRowMove(layout: TreeLayout, id: string, newLeft: number): RowMove | null {
  const me = layout.nodes[id];
  if (!me) return null;
  const rowNodes = Object.values(layout.nodes)
    .filter((n) => n.row === me.row)
    .sort((a, b) => a.x - b.x);
  const center = newLeft + CARD_W / 2;

  const units: string[][] = [];
  for (const n of rowNodes) {
    const last = units.at(-1);
    if (last && layout.nodes[last[0]].unit === n.unit) last.push(n.id);
    else units.push([n.id]);
  }
  const current = rowNodes.map((n) => n.id);
  const mine = units.find((u) => u.includes(id))!;
  const left = (pid: string) => layout.nodes[pid].x;
  const mid = (pid: string) => left(pid) + CARD_W / 2;

  let order: string[];
  let hintX: number;

  const lo = left(mine[0]);
  const hi = left(mine.at(-1)!) + CARD_W;
  if (mine.length > 1 && center >= lo && center <= hi) {
    // Reorder within the partner group.
    const others = mine.filter((m) => m !== id);
    const idx = others.filter((o) => mid(o) < center).length;
    const members = [...others];
    members.splice(idx, 0, id);
    order = units.flatMap((u) => (u === mine ? members : u));
    hintX =
      idx === 0
        ? left(others[0]) - PARTNER_GAP / 2
        : left(others[idx - 1]) + CARD_W + PARTNER_GAP / 2;
  } else {
    // Move the whole partner group.
    const rest = units.filter((u) => u !== mine);
    const unitMid = (u: string[]) => (left(u[0]) + left(u.at(-1)!) + CARD_W) / 2;
    const idx = rest.filter((u) => unitMid(u) < center).length;
    const next = [...rest];
    next.splice(idx, 0, mine);
    order = next.flat();
    hintX =
      idx === 0
        ? left(rest[0]?.[0] ?? id) - UNIT_GAP / 2
        : left(rest[idx - 1].at(-1)!) + CARD_W + UNIT_GAP / 2;
  }

  if (order.every((pid, i) => pid === current[i])) return null;
  return { order, hintX, y: me.y };
}
