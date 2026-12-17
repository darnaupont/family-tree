import { initials, isDeceased } from "@/lib/family/tree";
import { GENDER_STYLE, type Person } from "@/lib/family/types";

export default function Avatar({ person, size = 44 }: { person: Person; size?: number }) {
  const g = GENDER_STYLE[person.gender];
  const dead = isDeceased(person);
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold"
      style={{
        width: size,
        height: size,
        background: g.soft,
        color: g.accent,
        boxShadow: `inset 0 0 0 1.5px ${g.accent}33`,
        fontSize: size * 0.36,
        borderRadius: g.radius,
      }}
    >
      {person.photo ? (
        // A user-supplied data URL: next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.photo}
          alt=""
          draggable={false}
          className={`h-full w-full object-cover ${dead ? "grayscale-[55%]" : ""}`}
        />
      ) : (
        initials(person)
      )}
    </span>
  );
}
