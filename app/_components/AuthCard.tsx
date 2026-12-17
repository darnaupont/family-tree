import { TreeIcon } from "./icons";

/** The centred card used by the login and password pages. */
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="canvas-bg flex min-h-dvh w-full items-center justify-center p-5">
      <div className="pop-in w-full max-w-[400px] rounded-[28px] border border-stone-200/80 bg-white/90 p-8 shadow-[0_30px_80px_-30px_rgba(60,45,30,0.45)] backdrop-blur-xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-emerald-50 shadow-inner">
          <TreeIcon width={24} height={24} />
        </div>
        <h1 className="mt-5 font-serif text-[28px] leading-tight text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[14.5px] leading-relaxed text-stone-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}

export const authInput =
  "w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14.5px] text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10";

export const authButton =
  "flex w-full items-center justify-center rounded-xl bg-emerald-900 px-5 py-3 text-[14px] font-medium text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60";

export function Notice({ tone, children }: { tone: "error" | "info"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl px-3.5 py-2.5 text-[13.5px] leading-snug ${
        tone === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-900"
      }`}
    >
      {children}
    </p>
  );
}
