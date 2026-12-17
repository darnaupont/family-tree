import type { SVGProps } from "react";
import type { ChildKind, SiblingBond } from "@/lib/family/types";

type P = SVGProps<SVGSVGElement>;

const base = (props: P): P => ({
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  ...props,
});

export const HEART_PATH =
  "M12 20.5s-7.6-4.6-9.4-9.3C1.3 7.9 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.8 4.7-9.4 9.3-9.4 9.3z";

export const PlusIcon = (p: P) => (
  <svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>
);
export const MinusIcon = (p: P) => (
  <svg {...base(p)}><path d="M5 12h14" /></svg>
);
export const XIcon = (p: P) => (
  <svg {...base(p)}><path d="M18 6 6 18M6 6l12 12" /></svg>
);
export const SearchIcon = (p: P) => (
  <svg {...base(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const UndoIcon = (p: P) => (
  <svg {...base(p)}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
);
export const RedoIcon = (p: P) => (
  <svg {...base(p)}><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>
);
export const FitIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);
export const DownloadIcon = (p: P) => (
  <svg {...base(p)}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
);
export const UploadIcon = (p: P) => (
  <svg {...base(p)}><path d="M12 17V5M7 10l5-5 5 5M5 21h14" /></svg>
);
export const TrashIcon = (p: P) => (
  <svg {...base(p)}><path d="M4 7h16M9 7V4.5h6V7M18 7l-.8 12.2a2 2 0 0 1-2 1.8H8.8a2 2 0 0 1-2-1.8L6 7M10 11v6M14 11v6" /></svg>
);
export const CameraIcon = (p: P) => (
  <svg {...base(p)}><path d="M4 8.5h3l2-3h6l2 3h3V19H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const MoreIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="5" cy="12" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="19" cy="12" r="1.2" fill="currentColor" />
  </svg>
);
export const LinkIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
);
export const TreeIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="5" r="2.5" />
    <circle cx="6" cy="19" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="M12 7.5V12M6 16.5V12h12v4.5" />
  </svg>
);
export const SparkleIcon = (p: P) => (
  <svg {...base(p)}><path d="M12 3.5l1.9 4.9 4.9 1.9-4.9 1.9-1.9 4.9-1.9-4.9-4.9-1.9 4.9-1.9z" /><path d="M19 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" /></svg>
);
export const ChevronIcon = (p: P) => (
  <svg {...base(p)}><path d="m6 9 6 6 6-6" /></svg>
);
export const HeartIcon = (p: P) => (
  <svg {...base({ ...p, fill: "currentColor", stroke: "none" })}><path d={HEART_PATH} /></svg>
);
export const LogOutIcon = (p: P) => (
  <svg {...base(p)}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></svg>
);
export const GridIcon = (p: P) => (
  <svg {...base(p)}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
);

// ---------- child kinds and sibling closeness ----------

/** Biological child: a strand of DNA. */
export const DnaIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6" />
    <path d="M8.5 6.5h7M8.5 17.5h7" />
  </svg>
);
/** Adopted child: a house with a heart. */
export const HomeHeartIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5" />
    <path d="M12 17.2s-3-1.8-3-3.7c0-1 .8-1.8 1.7-1.8.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.9 0 1.7.8 1.7 1.8 0 1.9-3 3.7-3 3.7z" />
  </svg>
);
/** Distant sibling: two people far apart. */
export const ApartIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="4.5" cy="12" r="2" />
    <circle cx="19.5" cy="12" r="2" />
    <path d="M9 12h6M10.5 9.5 8 12l2.5 2.5M13.5 9.5 16 12l-2.5 2.5" />
  </svg>
);
/** Estranged sibling: a broken heart. */
export const BrokenHeartIcon = (p: P) => (
  <svg {...base(p)}>
    <path d={HEART_PATH} />
    <path d="M12 7.5 10.5 11l3 2-1.5 3.5" />
  </svg>
);

type Icon = (p: P) => React.JSX.Element;

export const CHILD_KIND_ICON: Record<ChildKind, Icon> = {
  biological: DnaIcon,
  adopted: HomeHeartIcon,
  step: LinkIcon,
};

export const SIBLING_BOND_ICON: Record<SiblingBond, Icon> = {
  close: HeartIcon,
  distant: ApartIcon,
  estranged: BrokenHeartIcon,
};

/** Icon colour for each closeness, used on the tree. */
export const SIBLING_BOND_COLOR: Record<SiblingBond, string> = {
  close: "#3f7d5c",
  distant: "#8a7d6c",
  estranged: "#c2453d",
};
