"use client";

import { useEffect, useRef, useState } from "react";
import { toAvatarDataUrl } from "@/lib/family/image";
import { commit } from "@/lib/family/store";
import * as T from "@/lib/family/tree";
import {
  GENDER_STYLE,
  PARTNER_STATUS_LABEL,
  CHILD_KIND_LABEL,
  SIBLING_BOND_LABEL,
  type Gender,
  type PartnerStatus,
  type Person,
  type ChildKind,
  type SiblingBond,
  type Tree,
} from "@/lib/family/types";
import Avatar from "./Avatar";
import {
  CameraIcon,
  ChevronIcon,
  DnaIcon,
  LinkIcon,
  PlusIcon,
  CHILD_KIND_ICON,
  SIBLING_BOND_ICON,
  TrashIcon,
  XIcon,
} from "./icons";

export type RelativeKind = "parent" | "partner" | "child" | "sibling";
type LinkKind = "parent" | "partner" | "child" | "sibling";

interface Props {
  tree: Tree;
  person: Person;
  autoFocusName: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onAddRelative: (kind: RelativeKind, coParentId?: string) => void;
  onDelete: () => void;
}

const inputCls =
  "w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-[14px] text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-emerald-900/30 focus:bg-white focus:ring-4 focus:ring-emerald-900/10";

export default function PersonPanel({
  tree,
  person,
  autoFocusName,
  onClose,
  onSelect,
  onAddRelative,
  onDelete,
}: Props) {
  const id = person.id;
  const g = GENDER_STYLE[person.gender];
  const parents = T.parentsOf(tree, id);
  const partners = T.partnersOf(tree, id);
  const children = T.childrenOf(tree, id);
  const siblings = T.siblingsOf(tree, id);
  const soloChildren = children.filter((c) => !partners.some((p) => c.parentIds.includes(p.id)));
  const fromParents = parents.length ? T.surnamesFromParents(parents) : null;
  const inherited =
    fromParents && (fromParents.lastName || fromParents.secondLastName) ? fromParents : null;

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [childMenu, setChildMenu] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkKind, setLinkKind] = useState<LinkKind>("parent");
  const [linkTarget, setLinkTarget] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocusName) firstNameRef.current?.focus();
  }, [autoFocusName]);

  const update = (patch: Partial<Person>, field: string) =>
    commit((t) => T.updatePerson(t, id, patch), `${id}:${field}`);

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      update({ photo: await toAvatarDataUrl(file) }, "photo");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not use that image.");
    }
  };

  const connect = () => {
    if (!linkTarget) return;
    const error =
      linkKind === "parent"
        ? T.canLinkParent(tree, id, linkTarget)
        : linkKind === "child"
          ? T.canLinkParent(tree, linkTarget, id)
          : linkKind === "sibling"
            ? T.canLinkSiblings(tree, id, linkTarget)
            : T.canLinkPartners(tree, id, linkTarget);
    if (error) {
      setMessage(error);
      return;
    }
    const newParentId = T.newId();
    commit((t) =>
      linkKind === "parent"
        ? T.linkParent(t, id, linkTarget)
        : linkKind === "child"
          ? T.linkParent(t, linkTarget, id)
          : linkKind === "sibling"
            ? T.linkSiblings(t, id, linkTarget, newParentId)
            : T.linkPartners(t, id, linkTarget),
    );
    setLinkTarget("");
    setMessage(null);
  };

  const candidates = Object.values(tree.people)
    .filter((p) => p.id !== id)
    .sort((a, b) => T.fullName(a).localeCompare(T.fullName(b)));

  const span = T.lifespan(person);
  const hasFamily = parents.length + partners.length + children.length + siblings.length > 0;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div
        className="relative shrink-0 px-6 pb-5 pt-6"
        style={{ background: `linear-gradient(180deg, ${g.soft} 0%, rgba(255,255,255,0) 100%)` }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition hover:bg-white hover:text-stone-900"
        >
          <XIcon />
        </button>
        <div className="flex items-center gap-4 pr-8">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative shrink-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-emerald-900/20"
            title="Change photo"
          >
            <Avatar person={person} size={76} />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-stone-900/45 text-white opacity-0 transition group-hover:opacity-100">
              <CameraIcon width={22} height={22} />
            </span>
          </button>
          <div className="min-w-0">
            <h2 className="line-clamp-2 break-words font-serif text-[24px] leading-tight text-stone-900">
              {T.fullName(person)}
            </h2>
            <p className="mt-0.5 text-sm text-stone-500">
              {span || "Dates unknown"}
              {person.birthPlace && <span className="text-stone-400"> · {person.birthPlace}</span>}
            </p>
            {person.photo && (
              <button
                type="button"
                onClick={() => update({ photo: "" }, "photo")}
                className="mt-1 text-xs text-stone-400 underline-offset-2 hover:text-stone-700 hover:underline"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-6 pb-8">
        {message && (
          <div className="pop-in flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
            <span className="flex-1">{message}</span>
            <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss">
              <XIcon width={14} height={14} />
            </button>
          </div>
        )}

        {/* Details */}
        <section className="space-y-3">
          <SectionTitle>Details</SectionTitle>
          <Field label="First name">
            <input
              ref={firstNameRef}
              className={inputCls}
              value={person.firstName}
              placeholder="First name"
              onChange={(e) => update({ firstName: e.target.value }, "firstName")}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First surname (father)">
              <input
                className={inputCls}
                value={person.lastName}
                placeholder="Father's surname"
                onChange={(e) => update({ lastName: e.target.value }, "lastName")}
              />
            </Field>
            <Field label="Second surname (mother)">
              <input
                className={inputCls}
                value={person.secondLastName}
                placeholder="Mother's surname"
                onChange={(e) => update({ secondLastName: e.target.value }, "secondLastName")}
              />
            </Field>
          </div>
          {inherited &&
            (inherited.lastName !== person.lastName ||
              inherited.secondLastName !== person.secondLastName) && (
              <button
                type="button"
                onClick={() => update(inherited, "surnames")}
                className="-mt-1 text-[12px] font-medium text-emerald-800 underline-offset-2 hover:underline"
              >
                Use parents&apos; surnames: {[inherited.lastName, inherited.secondLastName].filter(Boolean).join(" ")}
              </button>
            )}
          <Field label="Gender">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1">
              {(Object.keys(GENDER_STYLE) as Gender[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => update({ gender: key }, "gender")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[13px] font-medium transition ${
                    person.gender === key
                      ? "bg-white text-stone-900 shadow-sm"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: GENDER_STYLE[key].accent }} />
                  {GENDER_STYLE[key].label}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Born">
              <input
                className={inputCls}
                value={person.birthDate}
                placeholder="YYYY or YYYY-MM-DD"
                onChange={(e) => update({ birthDate: e.target.value }, "birthDate")}
              />
            </Field>
            <Field label="Died">
              <input
                className={inputCls}
                value={person.deathDate}
                placeholder="Living"
                onChange={(e) => update({ deathDate: e.target.value }, "deathDate")}
              />
            </Field>
          </div>
          <Field label="Birthplace">
            <input
              className={inputCls}
              value={person.birthPlace}
              placeholder="City, country"
              onChange={(e) => update({ birthPlace: e.target.value }, "birthPlace")}
            />
          </Field>
          <Field label="Notes">
            <textarea
              className={`${inputCls} min-h-[88px] resize-y leading-relaxed`}
              value={person.notes}
              placeholder="Stories, occupation, memories…"
              onChange={(e) => update({ notes: e.target.value }, "notes")}
            />
          </Field>
        </section>

        {/* Family */}
        <section className="space-y-3">
          <SectionTitle>Family</SectionTitle>
          {!hasFamily && (
            <p className="rounded-xl border border-dashed border-stone-200 px-4 py-3 text-[13px] text-stone-500">
              No relatives yet. Add a parent, partner, child or sibling to grow the tree.
            </p>
          )}
          <RelationGroup
            title="Parents"
            people={parents}
            onSelect={onSelect}
            extra={(p) => <ChildKindSelect child={person} parent={p} />}
            onRemove={(pid) => commit((t) => T.unlinkParent(t, id, pid))}
          />
          {partners.length > 0 && (
            <div>
              <div className="mb-1.5 text-[12px] font-medium text-stone-500">
                {partners.length === 1 ? "Partner and children" : "Partners and children"}
              </div>
              <div className="space-y-2">
                {partners.map((p) => (
                  <CoupleCard
                    key={p.id}
                    person={person}
                    partner={p}
                    kids={children.filter((c) => c.parentIds.includes(p.id))}
                    onSelect={onSelect}
                    onAddChild={() => onAddRelative("child", p.id)}
                    onRemoveChild={(cid) => commit((t) => T.unlinkParent(t, cid, id))}
                    onRemovePartner={() => {
                      if (children.some((c) => c.parentIds.includes(p.id))) {
                        setMessage(
                          `${T.fullName(person)} and ${T.fullName(p)} have children together, so they stay a couple. Set them to Separated or Divorced instead.`,
                        );
                        return;
                      }
                      commit((t) => T.unlinkPartners(t, id, p.id));
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          <RelationGroup
            title={partners.length ? "Children with an unknown other parent" : "Children"}
            people={soloChildren}
            onSelect={onSelect}
            extra={(c) => <ChildKindSelect child={c} parent={person} />}
            onRemove={(cid) => commit((t) => T.unlinkParent(t, cid, id))}
          />
          <RelationGroup
            title="Siblings"
            people={siblings}
            onSelect={onSelect}
            extra={(s) => <SiblingTags tree={tree} person={person} sibling={s} />}
          />

          <div className="grid grid-cols-2 gap-2 pt-1">
            <AddButton
              label="Parent"
              disabled={parents.length >= 2}
              hint="Already has two parents"
              onClick={() => onAddRelative("parent")}
            />
            <AddButton label="Partner" onClick={() => onAddRelative("partner")} />
            <div className="relative">
              <AddButton
                label="Child"
                onClick={() =>
                  partners.length > 1 ? setChildMenu((v) => !v) : onAddRelative("child", partners[0]?.id)
                }
                trailing={partners.length > 1 ? <ChevronIcon width={14} height={14} /> : null}
              />
              {childMenu && (
                <>
                  <button
                    type="button"
                    aria-hidden
                    tabIndex={-1}
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setChildMenu(false)}
                  />
                  <div className="pop-in absolute left-0 top-full z-20 mt-1 w-56 overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-xl">
                    {partners.map((p) => (
                      <MenuItem
                        key={p.id}
                        onClick={() => {
                          setChildMenu(false);
                          onAddRelative("child", p.id);
                        }}
                      >
                        With {T.fullName(p)}
                        {T.partnerStatus(person, p.id) !== "together" && (
                          <span className="text-stone-400">
                            {" "}({PARTNER_STATUS_LABEL[T.partnerStatus(person, p.id)].toLowerCase()})
                          </span>
                        )}
                      </MenuItem>
                    ))}
                    <MenuItem
                      onClick={() => {
                        setChildMenu(false);
                        onAddRelative("child");
                      }}
                    >
                      Other parent unknown
                    </MenuItem>
                  </div>
                </>
              )}
            </div>
            <AddButton label="Sibling" onClick={() => onAddRelative("sibling")} />
          </div>

          {/* Link to someone already in the tree */}
          <div className="rounded-2xl border border-stone-200">
            <button
              type="button"
              onClick={() => setLinkOpen((v) => !v)}
              className="flex w-full items-center gap-2 px-4 py-3 text-left text-[13px] font-medium text-stone-700"
            >
              <LinkIcon width={16} height={16} className="text-stone-400" />
              <span className="flex-1">Connect someone already in the tree</span>
              <ChevronIcon
                width={16}
                height={16}
                className={`text-stone-400 transition ${linkOpen ? "rotate-180" : ""}`}
              />
            </button>
            {linkOpen && (
              <div className="space-y-2 border-t border-stone-100 px-4 pb-4 pt-3">
                <select
                  className={inputCls}
                  value={linkTarget}
                  onChange={(e) => setLinkTarget(e.target.value)}
                >
                  <option value="">Choose a person…</option>
                  {candidates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {T.fullName(p)}
                      {T.yearOf(p.birthDate) ? ` (${T.yearOf(p.birthDate)})` : ""}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <select
                    className={inputCls}
                    value={linkKind}
                    onChange={(e) => setLinkKind(e.target.value as LinkKind)}
                  >
                    <option value="parent">is a parent of {person.firstName || "them"}</option>
                    <option value="partner">is a partner of {person.firstName || "them"}</option>
                    <option value="child">is a child of {person.firstName || "them"}</option>
                    <option value="sibling">is a sibling of {person.firstName || "them"}</option>
                  </select>
                  <button
                    type="button"
                    onClick={connect}
                    disabled={!linkTarget}
                    className="shrink-0 rounded-xl bg-emerald-900 px-4 text-[13px] font-medium text-white transition hover:bg-emerald-800 disabled:opacity-40"
                  >
                    Connect
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Danger zone */}
        <section>
          {confirmDelete ? (
            <div className="pop-in space-y-3 rounded-2xl bg-red-50 p-4">
              <p className="text-[13px] text-red-800">
                Delete <strong>{T.fullName(person)}</strong>? Their relationships will be removed too.
                You can undo this.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-stone-600 hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium text-red-600 transition hover:bg-red-50"
            >
              <TrashIcon width={16} height={16} />
              Delete person
            </button>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400">{children}</h3>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[12px] font-medium text-stone-500">{label}</span>
      {children}
    </label>
  );
}

function RelationGroup({
  title,
  people,
  onSelect,
  onRemove,
  extra,
}: {
  title: string;
  people: Person[];
  onSelect: (id: string) => void;
  onRemove?: (id: string) => void;
  extra?: (p: Person) => React.ReactNode;
}) {
  if (!people.length) return null;
  return (
    <div>
      <div className="mb-1.5 text-[12px] font-medium text-stone-500">{title}</div>
      <ul className="space-y-1">
        {people.map((p) => (
          <PersonRow key={p.id} person={p} onSelect={onSelect} onRemove={onRemove} extra={extra?.(p)} />
        ))}
      </ul>
    </div>
  );
}

function PersonRow({
  person: p,
  onSelect,
  onRemove,
  extra,
  size = 32,
}: {
  person: Person;
  onSelect: (id: string) => void;
  onRemove?: (id: string) => void;
  extra?: React.ReactNode;
  size?: number;
}) {
  return (
    <li className="group flex items-center rounded-xl transition hover:bg-stone-50">
      <button
        type="button"
        onClick={() => onSelect(p.id)}
        className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left"
      >
        <Avatar person={p} size={size} />
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-medium text-stone-800">{T.fullName(p)}</span>
          {T.lifespan(p) && (
            <span className="block text-[12px] tabular-nums text-stone-400">{T.lifespan(p)}</span>
          )}
        </span>
      </button>
      {extra}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(p.id)}
          title="Remove this link (if it was added by mistake)"
          aria-label={`Remove relationship with ${T.fullName(p)}`}
          className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 opacity-0 transition hover:bg-white hover:text-red-600 focus:opacity-100 group-hover:opacity-100"
        >
          <XIcon width={14} height={14} />
        </button>
      )}
    </li>
  );
}

/** One partnership: the partner, its status, and the children they had together. */
function CoupleCard({
  person,
  partner,
  kids,
  onSelect,
  onAddChild,
  onRemoveChild,
  onRemovePartner,
}: {
  person: Person;
  partner: Person;
  kids: Person[];
  onSelect: (id: string) => void;
  onAddChild: () => void;
  onRemoveChild: (id: string) => void;
  onRemovePartner: () => void;
}) {
  const status = T.partnerStatus(person, partner.id);
  return (
    <div className="rounded-2xl border border-stone-200 p-1.5">
      <ul>
        <PersonRow
          person={partner}
          onSelect={onSelect}
          onRemove={onRemovePartner}
          extra={
            <select
              aria-label={`Relationship with ${T.fullName(partner)}`}
              value={status}
              onChange={(e) =>
                commit((t) =>
                  T.setPartnerStatus(t, person.id, partner.id, e.target.value as PartnerStatus),
                )
              }
              className={`mr-1 shrink-0 cursor-pointer rounded-lg border px-2 py-1 text-[12px] font-medium outline-none transition focus:ring-4 focus:ring-emerald-900/10 ${
                status === "together"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-stone-200 bg-stone-100 text-stone-600"
              }`}
            >
              {(Object.keys(PARTNER_STATUS_LABEL) as PartnerStatus[]).map((s) => (
                <option key={s} value={s}>
                  {PARTNER_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          }
        />
      </ul>
      <div className="ml-[23px] border-l-2 border-stone-100 pl-2">
        {kids.length > 0 && (
          <ul>
            {kids.map((k) => (
              <PersonRow
                key={k.id}
                person={k}
                size={26}
                onSelect={onSelect}
                onRemove={onRemoveChild}
                extra={<ChildKindSelect child={k} parent={person} />}
              />
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={onAddChild}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-emerald-800 transition hover:bg-emerald-50"
        >
          <PlusIcon width={14} height={14} />
          Add child with {partner.firstName || "them"}
        </button>
      </div>
    </div>
  );
}

const tagCls =
  "shrink-0 cursor-pointer appearance-none rounded-lg border py-1 pl-6 pr-2 text-[12px] font-medium outline-none transition focus:ring-4 focus:ring-emerald-900/10";

/** A small select with the icon for its current value on the left. */
function IconSelect({
  icon: Icon,
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { icon: typeof DnaIcon }) {
  return (
    <span className="relative inline-flex shrink-0">
      <Icon
        width={13}
        height={13}
        className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2"
      />
      <select {...props} className={`${tagCls} ${className ?? ""}`}>
        {children}
      </select>
    </span>
  );
}

/** How close two siblings are, kept the same on both. */
/** How `child` is a child of `parent`: biological, adopted or step. */
function ChildKindSelect({ child, parent }: { child: Person; parent: Person }) {
  const kind = T.childKind(child, parent.id);
  return (
    <IconSelect
      icon={CHILD_KIND_ICON[kind]}
      title={CHILD_KIND_LABEL[kind]}
      aria-label={`How ${T.fullName(child)} is a child of ${T.fullName(parent)}`}
      value={kind}
      onChange={(e) =>
        commit((t) => T.setChildKind(t, child.id, parent.id, e.target.value as ChildKind))
      }
      className={`mr-1 ${
        kind === "biological"
          ? "border-stone-200 bg-stone-50 text-stone-600"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {(Object.keys(CHILD_KIND_LABEL) as ChildKind[]).map((k) => (
        <option key={k} value={k}>
          {CHILD_KIND_LABEL[k]}
        </option>
      ))}
    </IconSelect>
  );
}

function SiblingTags({ tree, person, sibling }: { tree: Tree; person: Person; sibling: Person }) {
  const bond = T.siblingBond(person, sibling.id);
  const half = T.isHalfSibling(tree, person.id, sibling.id);
  return (
    <div className="mr-1 flex shrink-0 items-center gap-1">
      {half && (
        <span
          title="They share only one parent"
          className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-500"
        >
          Half
        </span>
      )}
      <IconSelect
        icon={SIBLING_BOND_ICON[bond]}
        title={SIBLING_BOND_LABEL[bond]}
        aria-label={`Relationship with ${T.fullName(sibling)}`}
        value={bond}
        onChange={(e) =>
          commit((t) => T.setSiblingBond(t, person.id, sibling.id, e.target.value as SiblingBond))
        }
        className={
          bond === "close"
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : bond === "distant"
              ? "border-stone-200 bg-stone-100 text-stone-600"
              : "border-red-200 bg-red-50 text-red-700"
        }
      >
        {(Object.keys(SIBLING_BOND_LABEL) as SiblingBond[]).map((b) => (
          <option key={b} value={b}>
            {SIBLING_BOND_LABEL[b]}
          </option>
        ))}
      </IconSelect>
    </div>
  );
}

function AddButton({
  label,
  onClick,
  disabled,
  hint,
  trailing,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? hint : `Add ${label.toLowerCase()}`}
      className="flex w-full items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[13px] font-medium text-stone-700 transition hover:border-emerald-900/25 hover:bg-emerald-50/50 hover:text-emerald-950 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-200 disabled:hover:bg-white"
    >
      <PlusIcon width={15} height={15} className="text-emerald-800" />
      <span className="flex-1 text-left">{label}</span>
      {trailing}
    </button>
  );
}

function MenuItem({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full truncate rounded-lg px-3 py-2 text-left text-[13px] text-stone-700 hover:bg-stone-100"
    >
      {children}
    </button>
  );
}
