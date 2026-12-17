export type Gender = "female" | "male";

export interface Person {
  id: string;
  firstName: string;
  /** First surname, inherited from the father. */
  lastName: string;
  /** Second surname, inherited from the mother. */
  secondLastName: string;
  gender: Gender;
  /** Free text, usually "YYYY" or "YYYY-MM-DD". */
  birthDate: string;
  deathDate: string;
  birthPlace: string;
  notes: string;
  /** Small JPEG data URL, or "" for none. */
  photo: string;
  /** At most two. */
  parentIds: string[];
  /** Kept symmetric: if A lists B, B lists A. */
  partnerIds: string[];
  /** Status of each partnership, by partner id; missing means "together". Kept symmetric. */
  partnerStatus: Record<string, PartnerStatus>;
  /** How this person is a child of each parent, by parent id; missing means "biological". */
  childKind: Record<string, ChildKind>;
  /** How close each sibling tie is, by sibling id; missing means "close". Kept symmetric. */
  siblingBond: Record<string, SiblingBond>;
  /** Position in their row, set when the user drags cards to reorder it. */
  order?: number;
}

export type PartnerStatus = "together" | "separated" | "divorced";

export const PARTNER_STATUS_LABEL: Record<PartnerStatus, string> = {
  together: "Together",
  separated: "Separated",
  divorced: "Divorced",
};

export type ChildKind = "biological" | "adopted";

export const CHILD_KIND_LABEL: Record<ChildKind, string> = {
  biological: "Biological",
  adopted: "Adopted",
};

export type SiblingBond = "close" | "distant" | "estranged";

export const SIBLING_BOND_LABEL: Record<SiblingBond, string> = {
  close: "Close",
  distant: "Distant",
  estranged: "Estranged",
};

export interface Tree {
  name: string;
  people: Record<string, Person>;
}

export const GENDER_STYLE: Record<
  Gender,
  { label: string; accent: string; soft: string; radius: string }
> = {
  female: { label: "Female", accent: "#c4577b", soft: "#fbeaf0", radius: "4rem" },
  male: { label: "Male", accent: "#3e6ea6", soft: "#e7eef8", radius: "0" },
  // other: { label: "Unspecified", accent: "#5c8c6c", soft: "#e8f2ea", radius: "50%" },
};
