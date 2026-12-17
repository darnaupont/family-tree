import { PlusIcon, SparkleIcon } from "./icons";

export default function EmptyState({ onAdd, onSample }: { onAdd: () => void; onSample: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
      <div className="pop-in pointer-events-auto w-full max-w-lg rounded-[28px] border border-stone-200/80 bg-white/90 p-8 text-center shadow-[0_30px_80px_-30px_rgba(60,45,30,0.45)] backdrop-blur-xl">
        <Illustration />
        <h1 className="mt-6 font-serif text-[30px] leading-tight text-stone-900">Every family has a story</h1>
        <p className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-stone-500">
          Start with yourself or an ancestor, then add parents, partners and children to watch your tree grow.
        </p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-900 px-5 py-3 text-[14px] font-medium text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98]"
          >
            <PlusIcon width={17} height={17} />
            Add the first person
          </button>
          <button
            type="button"
            onClick={onSample}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-5 py-3 text-[14px] font-medium text-stone-700 transition hover:bg-stone-50"
          >
            <SparkleIcon width={17} height={17} className="text-amber-600" />
            Explore an example
          </button>
        </div>
        <p className="mt-6 text-[12px] text-stone-400">Saved automatically in this browser.</p>
      </div>
    </div>
  );
}

function Illustration() {
  const node = (cx: number, cy: number, fill: string, stroke: string) => (
    <g>
      <circle cx={cx} cy={cy} r="15" fill={fill} stroke={stroke} strokeWidth="2" />
      <circle cx={cx} cy={cy - 3} r="5" fill={stroke} opacity="0.55" />
      <path d={`M${cx - 8},${cy + 9} a8,7 0 0 1 16,0`} fill={stroke} opacity="0.55" />
    </g>
  );
  return (
    <svg viewBox="0 0 220 120" className="mx-auto h-28 w-auto" aria-hidden>
      <g fill="none" stroke="#c9bba6" strokeWidth="2" strokeLinecap="round">
        <path d="M85 26 H135" />
        <path d="M110 26 V60 M50 60 H170 M50 60 V82 M110 60 V82 M170 60 V82" />
      </g>
      <circle cx="110" cy="26" r="7" fill="#fff" stroke="#ead3da" strokeWidth="1.5" />
      <path d="M110 30 s-4-2.5-4-5a2.2 2.2 0 0 1 4-1.2 2.2 2.2 0 0 1 4 1.2c0 2.5-4 5-4 5z" fill="#cf5d80" />
      {node(70, 26, "#e7eef8", "#3e6ea6")}
      {node(150, 26, "#fbeaf0", "#c4577b")}
      {node(50, 97, "#fbeaf0", "#c4577b")}
      {node(110, 97, "#e8f2ea", "#5c8c6c")}
      {node(170, 97, "#e7eef8", "#3e6ea6")}
    </svg>
  );
}
