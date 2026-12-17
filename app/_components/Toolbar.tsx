"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SaveStatus } from "@/lib/family/store";
import { fullName, lifespan } from "@/lib/family/tree";
import type { Person } from "@/lib/family/types";
import Avatar from "./Avatar";
import {
  DownloadIcon,
  FitIcon,
  GridIcon,
  LogOutIcon,
  MoreIcon,
  PlusIcon,
  RedoIcon,
  SearchIcon,
  SparkleIcon,
  TrashIcon,
  TreeIcon,
  UndoIcon,
  UploadIcon,
} from "./icons";

interface Props {
  name: string;
  people: Person[];
  generations: number;
  canUndo: boolean;
  canRedo: boolean;
  save: SaveStatus;
  email: string;
  onSignOut: () => void;
  onRename: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onSample: () => void;
  onClear: () => void;
  canResetOrder: boolean;
  onResetOrder: () => void;
  onAdd: () => void;
  onPick: (id: string) => void;
}

const pill =
  "pointer-events-auto rounded-2xl border border-stone-200/80 bg-white/90 shadow-[0_8px_30px_-14px_rgba(60,45,30,0.35)] backdrop-blur-xl";

export default function Toolbar(props: Props) {
  const { name, people, generations, canUndo, canRedo } = props;
  const [menu, setMenu] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const count = people.length;

  return (
    <header className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center gap-3">
      <div className={`${pill} flex min-w-0 items-center gap-3 py-2 pl-2 pr-4`}>
        <Link
          href="/"
          title="All family trees"
          aria-label="All family trees"
          className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-emerald-50 shadow-inner transition hover:brightness-125"
        >
          <TreeIcon width={20} height={20} className="group-hover:hidden" />
          <GridIcon width={18} height={18} className="hidden group-hover:block" />
        </Link>
        <div className="min-w-0">
          <input
            value={name}
            onChange={(e) => props.onRename(e.target.value)}
            aria-label="Family tree name"
            maxLength={200}
            spellCheck={false}
            className="w-[200px] max-w-full truncate rounded-md bg-transparent font-serif text-[18px] leading-tight text-stone-900 outline-none focus:bg-stone-100/70"
          />
          <div className="text-[11.5px] text-stone-500">
            {count} {count === 1 ? "person" : "people"}
            {generations > 0 && ` · ${generations} ${generations === 1 ? "generation" : "generations"}`}
            {" · "}
            <SaveBadge save={props.save} />
          </div>
        </div>
      </div>

      <SearchBox people={people} onPick={props.onPick} />

      <div className={`${pill} ml-auto flex items-center gap-0.5 p-1.5`}>
        <IconButton label="Undo (⌘Z)" disabled={!canUndo} onClick={props.onUndo}>
          <UndoIcon />
        </IconButton>
        <IconButton label="Redo (⇧⌘Z)" disabled={!canRedo} onClick={props.onRedo}>
          <RedoIcon />
        </IconButton>
        <span className="mx-1 hidden h-6 w-px bg-stone-200 sm:block" />
        <IconButton label="Fit tree to screen" onClick={props.onFit} className="hidden sm:flex">
          <FitIcon />
        </IconButton>
        {/* <IconButton label="Export as JSON" onClick={props.onExport} disabled={count === 0} className="hidden sm:flex">
          <DownloadIcon />
        </IconButton>
        <IconButton label="Import JSON" onClick={() => fileRef.current?.click()} className="hidden sm:flex">
          <UploadIcon />
        </IconButton> */}
        <div className="relative">
          <IconButton label="More" onClick={() => setMenu((v) => !v)}>
            <MoreIcon />
          </IconButton>
          {menu && (
            <>
              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenu(false)}
              />
              <div className="pop-in absolute right-0 top-full z-20 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl">
                <MenuItem icon={<SparkleIcon width={16} height={16} />} onClick={() => { setMenu(false); props.onSample(); }}>
                  Load example family
                </MenuItem>
                <MenuItem icon={<DownloadIcon width={16} height={16} />} onClick={() => { setMenu(false); props.onExport(); }}>
                  Export as JSON
                </MenuItem>
                <MenuItem icon={<UploadIcon width={16} height={16} />} onClick={() => { setMenu(false); fileRef.current?.click(); }}>
                  Import JSON
                </MenuItem>
                {props.canResetOrder && (
                  <MenuItem icon={<UndoIcon width={16} height={16} />} onClick={() => { setMenu(false); props.onResetOrder(); }}>
                    Reset arrangement
                  </MenuItem>
                )}
                <MenuItem danger icon={<TrashIcon width={16} height={16} />} onClick={() => { setMenu(false); props.onClear(); }}>
                  Clear tree
                </MenuItem>
                <div className="my-1 h-px bg-stone-100" />
                <Link
                  href="/"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-stone-700 transition hover:bg-stone-100"
                >
                  <span className="text-stone-400"><GridIcon width={16} height={16} /></span>
                  All family trees
                </Link>
                <MenuItem icon={<LogOutIcon width={16} height={16} />} onClick={() => { setMenu(false); props.onSignOut(); }}>
                  Sign out
                </MenuItem>
                <p className="truncate px-3 pb-1 pt-1.5 text-[11.5px] text-stone-400" title={props.email}>
                  {props.email}
                </p>
              </div>
            </>
          )}
        </div>
        {/* <button
          type="button"
          onClick={props.onAdd}
          className="ml-1 flex h-9 items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98]"
        >
          <PlusIcon width={16} height={16} />
          <span className="hidden sm:inline">Add person</span>
        </button> */}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) props.onImport(f);
          }}
        />
      </div>
    </header>
  );
}

const SAVE_LABEL: Record<SaveStatus, { text: string; cls: string }> = {
  saved: { text: "Saved", cls: "text-stone-400" },
  pending: { text: "Saving…", cls: "text-stone-400" },
  saving: { text: "Saving…", cls: "text-stone-400" },
  error: { text: "Not saved: retrying", cls: "text-red-600" },
  conflict: { text: "Not saved", cls: "text-amber-700" },
};

function SaveBadge({ save }: { save: SaveStatus }) {
  const { text, cls } = SAVE_LABEL[save];
  return (
    <span role="status" className={cls}>
      {text}
    </span>
  );
}

function SearchBox({ people, onPick }: { people: Person[]; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return people
      .filter((p) => fullName(p).toLowerCase().includes(s) || p.birthPlace.toLowerCase().includes(s))
      .slice(0, 8);
  }, [q, people]);

  // "/" focuses search, like many apps.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || t.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (id: string) => {
    onPick(id);
    setQ("");
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div className={`${pill} relative mx-auto hidden w-[340px] md:block`}>
      <label className="flex items-center gap-2 px-3.5 py-2.5">
        <SearchIcon width={17} height={17} className="text-stone-400" />
        <input
          ref={inputRef}
          value={q}
          placeholder="Search people or places"
          aria-label="Search people"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-stone-800 outline-none placeholder:text-stone-400"
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              pick(results[active].id);
            } else if (e.key === "Escape") {
              setQ("");
              inputRef.current?.blur();
            }
          }}
        />
        <kbd className="rounded-md border border-stone-200 px-1.5 text-[11px] text-stone-400">/</kbd>
      </label>
      {open && q.trim() && (
        <div className="pop-in absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl">
          {results.length === 0 ? (
            <div className="px-3 py-2.5 text-[13px] text-stone-500">No one matches “{q.trim()}”.</div>
          ) : (
            results.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(p.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left ${i === active ? "bg-stone-100" : ""
                  }`}
              >
                <Avatar person={p} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-stone-800">{fullName(p)}</span>
                  <span className="block truncate text-[12px] text-stone-400">
                    {[lifespan(p), p.birthPlace].filter(Boolean).join(" · ") || " "}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  className = "flex",
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`${className} h-9 w-9 items-center justify-center rounded-xl text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 disabled:pointer-events-none disabled:opacity-35`}
    >
      {children}
    </button>
  );
}

function MenuItem({
  icon,
  onClick,
  danger,
  children,
}: {
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${danger ? "text-red-600 hover:bg-red-50" : "text-stone-700 hover:bg-stone-100"
        }`}
    >
      <span className={danger ? "text-red-500" : "text-stone-400"}>{icon}</span>
      {children}
    </button>
  );
}
