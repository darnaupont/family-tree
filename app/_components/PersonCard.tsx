import { CARD_H, CARD_W } from "@/lib/family/layout";
import { isDeceased, lifespan, surnames } from "@/lib/family/tree";
import { GENDER_STYLE, type Person } from "@/lib/family/types";
import Avatar from "./Avatar";

export type CardState = "normal" | "selected" | "related" | "dim";

interface Props {
  person: Person;
  x: number;
  y: number;
  state: CardState;
  onClick: () => void;
  onDoubleClick: () => void;
  /** Pointer handlers for dragging the card along its row. */
  drag: Pick<
    React.DOMAttributes<HTMLButtonElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
  >;
}

export default function PersonCard({ person, x, y, state, onClick, onDoubleClick, drag }: Props) {
  const g = GENDER_STYLE[person.gender];
  const span = lifespan(person);
  const selected = state === "selected";
  return (
    <button
      type="button"
      data-node
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      {...drag}
      aria-pressed={selected}
      className={`absolute flex items-center gap-3 rounded-2xl border bg-white pl-4 pr-3 text-left outline-none transition-[opacity,box-shadow,transform,border-color] duration-200 focus-visible:ring-4 focus-visible:ring-emerald-900/20 ${state === "dim" ? "opacity-35 hover:opacity-80" : ""
        } ${selected ? "-translate-y-0.5" : "hover:-translate-y-0.5"}`}
      style={{
        left: x,
        top: y,
        width: CARD_W,
        height: CARD_H,
        borderColor: selected ? g.accent : "rgba(214, 205, 192, 0.9)",
        boxShadow: selected
          ? `0 0 0 4px ${g.soft}, 0 16px 32px -14px rgba(60, 45, 30, 0.4)`
          : "0 1px 2px rgba(60, 45, 30, 0.05), 0 8px 20px -10px rgba(60, 45, 30, 0.22)",
        opacity: isDeceased(person) ? 0.65 : 1,
      }}
    >
      <span
        className="absolute left-0 top-1/2 h-9 w-[3px] -translate-y-1/2 rounded-r-full"
        style={{ background: g.accent }}
      />
      <Avatar person={person} size={46} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-tight text-stone-800">
          {person.firstName || surnames(person) || "Unnamed"}
        </span>
        <span className="block truncate text-[13px] leading-snug text-stone-500">
          {person.firstName ? surnames(person) || " " : " "}
        </span>
        <span className="mt-0.5 block truncate text-[11.5px] tabular-nums text-stone-400">
          {isDeceased(person) && <span className="mr-0.5">†</span>}
          {span || " "}
        </span>
      </span>
    </button>
  );
}
