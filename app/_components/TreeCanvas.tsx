"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CARD_H, CARD_W, type ChildEdge, type TreeLayout } from "@/lib/family/layout";
import { planRowMove, type RowMove } from "@/lib/family/reorder";
import { ancestorsOf, descendantsOf, fullName } from "@/lib/family/tree";
import { PARTNER_STATUS_LABEL, SIBLING_BOND_LABEL, type Tree } from "@/lib/family/types";
import {
  CHILD_KIND_ICON,
  FitIcon,
  HEART_PATH,
  MinusIcon,
  PlusIcon,
  SIBLING_BOND_COLOR,
  SIBLING_BOND_ICON,
} from "./icons";
import PersonCard, { type CardState } from "./PersonCard";

const MIN_K = 0.15;
const MAX_K = 2.2;
const TOP_INSET = 80;
const GRID = 24;
const EASE = "cubic-bezier(.2,.8,.2,1)";
/** Horizontal room the person panel takes on wide screens. */
export const PANEL_SPACE = 428;

const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));

interface Props {
  tree: Tree;
  layout: TreeLayout;
  selectedId: string | null;
  rightInset: number;
  fitRequest: number;
  focusRequest: { id: string; n: number } | null;
  onSelect: (id: string | null) => void;
  onReorder: (order: string[]) => void;
}

export default function TreeCanvas({
  tree,
  layout,
  selectedId,
  rightInset,
  fitRequest,
  focusRequest,
  onSelect,
  onReorder,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const zoomLabelRef = useRef<HTMLSpanElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(
    null,
  );

  // The view transform is applied straight to the DOM: panning never re-renders React.
  const apply = useCallback((animate: boolean) => {
    const w = worldRef.current;
    const c = containerRef.current;
    if (!w || !c) return;
    const { x, y, k } = view.current;
    const t = animate ? `420ms ${EASE}` : "0s";
    w.style.transition = `transform ${t}`;
    w.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    c.style.transition = `background-position ${t}, background-size ${t}`;
    c.style.backgroundSize = `${GRID * k}px ${GRID * k}px`;
    c.style.backgroundPosition = `${x}px ${y}px`;
    if (zoomLabelRef.current) zoomLabelRef.current.textContent = `${Math.round(k * 100)}%`;
  }, []);

  const visibleCenter = useCallback(() => {
    const c = containerRef.current!;
    const inset = c.clientWidth < 640 ? 0 : rightInset;
    return {
      cx: (c.clientWidth - inset) / 2,
      cy: TOP_INSET + (c.clientHeight - TOP_INSET) / 2,
    };
  }, [rightInset]);

  const fit = useCallback(
    (animate: boolean) => {
      const c = containerRef.current;
      const b = layout.bounds;
      if (!c || !b) return;
      const inset = c.clientWidth < 640 ? 0 : rightInset;
      const pad = 56;
      const cw = c.clientWidth - inset - pad * 2;
      const ch = c.clientHeight - TOP_INSET - pad * 2;
      const bw = b.maxX - b.minX;
      const bh = b.maxY - b.minY;
      const k = clampK(Math.min(cw / bw, ch / bh, 1));
      view.current = {
        k,
        x: pad + (cw - bw * k) / 2 - b.minX * k,
        y: TOP_INSET + pad + (ch - bh * k) / 2 - b.minY * k,
      };
      apply(animate);
    },
    [layout.bounds, rightInset, apply],
  );

  const focusOn = useCallback(
    (id: string, minK = 0.7) => {
      const n = layout.nodes[id];
      if (!n || !containerRef.current) return;
      const { cx, cy } = visibleCenter();
      const k = clampK(Math.max(view.current.k, minK));
      view.current = { k, x: cx - (n.x + CARD_W / 2) * k, y: cy - (n.y + CARD_H / 2) * k };
      apply(true);
    },
    [layout.nodes, visibleCenter, apply],
  );

  const zoomAt = useCallback(
    (factor: number, px: number, py: number, animate: boolean) => {
      const v = view.current;
      const k = clampK(v.k * factor);
      v.x = px - (px - v.x) * (k / v.k);
      v.y = py - (py - v.y) * (k / v.k);
      v.k = k;
      apply(animate);
    },
    [apply],
  );

  // Fit on first render with people, and whenever the app asks.
  const fittedFor = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!layout.bounds || fittedFor.current === fitRequest) return;
    const first = fittedFor.current === null;
    fittedFor.current = fitRequest;
    fit(!first);
  }, [fitRequest, layout.bounds, fit]);

  // Centre a person once they exist in the layout (they may have just been added).
  const focusedFor = useRef(0);
  useLayoutEffect(() => {
    if (!focusRequest || focusRequest.n === focusedFor.current) return;
    if (!layout.nodes[focusRequest.id]) return;
    focusedFor.current = focusRequest.n;
    focusOn(focusRequest.id);
  }, [focusRequest, layout.nodes, focusOn]);

  // Trackpad: scroll pans, pinch (ctrl+wheel) zooms. Mouse: ⌘/Ctrl+wheel zooms.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const scale = e.deltaMode === 1 ? 16 : 1;
      if (e.ctrlKey || e.metaKey) {
        const r = el.getBoundingClientRect();
        zoomAt(Math.exp(-e.deltaY * scale * 0.01), e.clientX - r.left, e.clientY - r.top, false);
      } else {
        view.current.x -= e.deltaX * scale;
        view.current.y -= e.deltaY * scale;
        apply(false);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, apply]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-node]")) return;
    drag.current = { x: e.clientX, y: e.clientY, vx: view.current.x, vy: view.current.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = "true";
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    view.current.x = d.vx + dx;
    view.current.y = d.vy + dy;
    apply(false);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (d && !d.moved) onSelect(null);
  };

  // Dragging a card sideways reorders its row.
  const cardDrag = useRef<{ id: string; el: HTMLElement; sx: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const [dropHint, setDropHint] = useState<RowMove | null>(null);

  const cardDragHandlers = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      cardDrag.current = { id, el: e.currentTarget, sx: e.clientX, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = cardDrag.current;
      if (!d || d.id !== id) return;
      const dx = (e.clientX - d.sx) / view.current.k;
      if (!d.moved && Math.abs(dx) * view.current.k < 6) return;
      d.moved = true;
      d.el.style.transition = "none";
      d.el.style.transform = `translate(${dx}px, -6px) rotate(${Math.max(-2, Math.min(2, dx / 80))}deg)`;
      d.el.style.zIndex = "20";
      d.el.style.cursor = "grabbing";
      d.el.style.boxShadow = "0 24px 40px -16px rgba(60, 45, 30, 0.45)";
      const plan = planRowMove(layout, id, layout.nodes[id].x + dx);
      setDropHint((prev) =>
        prev?.hintX === plan?.hintX && prev?.y === plan?.y ? prev : plan,
      );
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      const d = cardDrag.current;
      cardDrag.current = null;
      if (!d || !d.moved) return;
      for (const k of ["transition", "transform", "zIndex", "cursor", "boxShadow"] as const) {
        d.el.style[k] = "";
      }
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 0);
      setDropHint(null);
      const dx = (e.clientX - d.sx) / view.current.k;
      const plan = planRowMove(layout, id, layout.nodes[id].x + dx);
      if (plan) onReorder(plan.order);
    },
    onPointerCancel: () => {
      const d = cardDrag.current;
      cardDrag.current = null;
      if (!d) return;
      for (const k of ["transition", "transform", "zIndex", "cursor", "boxShadow"] as const) {
        d.el.style[k] = "";
      }
      setDropHint(null);
    },
  });

  const onCardClick = (id: string) => {
    // A drag ends with a click event; it isn't a selection.
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    onSelect(id);
    // Keep the card clear of the panel that is about to open.
    const c = containerRef.current;
    const n = layout.nodes[id];
    if (!c || !n || c.clientWidth < 640) return;
    const v = view.current;
    const right = v.x + (n.x + CARD_W) * v.k;
    const limit = c.clientWidth - PANEL_SPACE - 24;
    if (right > limit) {
      v.x -= right - limit;
      apply(true);
    }
  };

  // Lineage highlight for the selected person.
  const focus = useMemo(() => {
    if (!selectedId || !tree.people[selectedId]) return null;
    const anc = ancestorsOf(tree, selectedId);
    const desc = descendantsOf(tree, selectedId);
    const line = new Set([selectedId, ...anc, ...desc]);
    const related = new Set(line);
    for (const id of [selectedId, ...desc]) {
      for (const p of tree.people[id].partnerIds) related.add(p);
      for (const p of tree.people[id].parentIds) related.add(p);
    }
    return { anc, desc, line, related };
  }, [tree, selectedId]);

  const nodeState = (id: string): CardState => {
    if (!focus) return "normal";
    if (id === selectedId) return "selected";
    return focus.related.has(id) ? "related" : "dim";
  };
  const childEdgeClass = (e: ChildEdge) => {
    if (!focus) return "edge";
    const up = (e.childId === selectedId || focus.anc.has(e.childId)) && e.parentIds.some((p) => focus.anc.has(p));
    const down = focus.desc.has(e.childId) && e.parentIds.some((p) => p === selectedId || focus.desc.has(p));
    return up || down ? "edge edge-on" : "edge edge-dim";
  };
  const siblingOn = (a: string, b: string) =>
    !focus || a === selectedId || b === selectedId;
  const partnerOn = (a: string, b: string) =>
    !focus ||
    (focus.related.has(a) && focus.related.has(b) && (focus.line.has(a) || focus.line.has(b)));

  return (
    <>
      <div
        ref={containerRef}
        className="canvas-bg absolute inset-0 cursor-grab touch-none select-none overflow-hidden data-[dragging=true]:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div ref={worldRef} className="absolute left-0 top-0 origin-top-left">
          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1" aria-hidden>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {layout.childEdges.map((e) => (
                <path key={e.id} d={e.path} className={childEdgeClass(e)} />
              ))}
              {layout.siblingEdges.map((e) => (
                <path
                  key={e.id}
                  d={e.path}
                  className={`edge edge-sibling ${focus ? (siblingOn(e.a, e.b) ? "edge-on" : "edge-dim") : ""}`}
                />
              ))}
              {layout.partnerEdges.map((e) => (
                <path
                  key={e.id}
                  d={e.path}
                  className={`edge edge-partner ${e.mid && e.status === "together" ? "" : "edge-dashed"} ${
                    e.status === "together" ? "" : "edge-ended"
                  } ${
                    focus ? (partnerOn(e.a, e.b) ? "edge-on" : "edge-dim") : ""
                  }`}
                />
              ))}
            </g>
            {layout.childEdges.map((e) => {
              if (!e.kinds.length) return null;
              const shown = [...new Set(e.kinds.map((k) => k.kind))];
              const label = e.kinds
                .map(({ parentId, kind }) => {
                  const parent = tree.people[parentId] ? fullName(tree.people[parentId]) : "a parent";
                  return kind === "adopted" ? `Adopted by ${parent}` : `Step-child of ${parent}`;
                })
                .join(" · ");
              return (
                <Badge
                  key={`kind-${e.id}`}
                  x={e.badge.x}
                  y={e.badge.y}
                  label={label}
                  dim={focus !== null && childEdgeClass(e).includes("edge-dim")}
                  icons={shown.map((k) => ({ Icon: CHILD_KIND_ICON[k], color: "#7a6a58" }))}
                />
              );
            })}
            {layout.siblingEdges.map((e) => (
              <Badge
                key={e.id}
                x={e.mid.x}
                y={e.mid.y}
                label={SIBLING_BOND_LABEL[e.bond]}
                dim={focus !== null && !siblingOn(e.a, e.b)}
                stroke={e.bond === "estranged" ? "#f0c9c5" : "#ddd5c9"}
                icons={[{ Icon: SIBLING_BOND_ICON[e.bond], color: SIBLING_BOND_COLOR[e.bond] }]}
              />
            ))}
            {layout.partnerEdges.map((e) =>
              e.mid ? (
                <g
                  key={e.id}
                  transform={`translate(${e.mid.x} ${e.mid.y})`}
                  className={`transition-opacity duration-200 ${focus && !partnerOn(e.a, e.b) ? "opacity-25" : ""}`}
                >
                  <title>{PARTNER_STATUS_LABEL[e.status]}</title>
                  <circle
                    r="11"
                    fill="#fff"
                    stroke={e.status === "together" ? "#ead3da" : "#ddd5c9"}
                    strokeWidth="1.5"
                  />
                  {e.status === "divorced" ? (
                    // The usual genealogy mark for a divorce: a double slash.
                    <path d="M-4.5,4 L-0.5,-4 M0.5,4 L4.5,-4" stroke="#9c8f7e" strokeWidth="1.6" strokeLinecap="round" />
                  ) : (
                    <path
                      d={HEART_PATH}
                      transform="translate(-6 -6.3) scale(0.5)"
                      fill={e.status === "together" ? "#cf5d80" : "#c2b6a6"}
                    />
                  )}
                </g>
              ) : null,
            )}
          </svg>
          {dropHint && (
            <div
              className="pointer-events-none absolute w-1 -translate-x-1/2 rounded-full bg-emerald-700 shadow-[0_0_0_4px_rgba(4,120,87,0.15)]"
              style={{ left: dropHint.hintX, top: dropHint.y - 8, height: CARD_H + 16 }}
            />
          )}
          {Object.values(layout.nodes).map((n) => (
            <PersonCard
              key={n.id}
              person={tree.people[n.id]}
              x={n.x}
              y={n.y}
              state={nodeState(n.id)}
              onClick={() => onCardClick(n.id)}
              onDoubleClick={() => focusOn(n.id, 1)}
              drag={cardDragHandlers(n.id)}
            />
          ))}
        </div>
      </div>

      <div
        hidden={!layout.bounds}
        className="absolute bottom-4 left-4 z-10 flex items-center gap-0.5 rounded-full border border-stone-200/80 bg-white/90 p-1 shadow-[0_8px_24px_-12px_rgba(60,45,30,0.35)] backdrop-blur">
        <ZoomButton
          label="Zoom out"
          onClick={() => {
            const { cx, cy } = visibleCenter();
            zoomAt(1 / 1.25, cx, cy, true);
          }}
        >
          <MinusIcon width={16} height={16} />
        </ZoomButton>
        <span ref={zoomLabelRef} className="w-11 text-center text-xs font-medium tabular-nums text-stone-600">
          100%
        </span>
        <ZoomButton
          label="Zoom in"
          onClick={() => {
            const { cx, cy } = visibleCenter();
            zoomAt(1.25, cx, cy, true);
          }}
        >
          <PlusIcon width={16} height={16} />
        </ZoomButton>
        <span className="mx-1 h-5 w-px bg-stone-200" />
        <ZoomButton label="Fit to screen" onClick={() => fit(true)}>
          <FitIcon width={16} height={16} />
        </ZoomButton>
      </div>
    </>
  );
}

function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
    >
      {children}
    </button>
  );
}

/** A small white pill of icons drawn on a line of the tree. */
function Badge({
  x,
  y,
  label,
  icons,
  dim,
  stroke = "#ddd5c9",
}: {
  x: number;
  y: number;
  label: string;
  icons: { Icon: (p: React.SVGProps<SVGSVGElement>) => React.JSX.Element; color: string }[];
  dim: boolean;
  stroke?: string;
}) {
  const w = 8 + icons.length * 14;
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={`transition-opacity duration-200 ${dim ? "opacity-25" : ""}`}
    >
      <title>{label}</title>
      <rect x={-w / 2} y={-10} width={w} height={20} rx={10} fill="#fff" stroke={stroke} strokeWidth="1.5" />
      {icons.map(({ Icon, color }, i) => (
        <Icon key={i} x={-w / 2 + 5 + i * 14} y={-6} width={12} height={12} style={{ color }} />
      ))}
    </g>
  );
}
