/** Migo, the chatbot's yeti mascot. */
export const MigoFace = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    {/* fur */}
    <path
      d="M32 5l5 5 7-3 2 7 8 1-1 8 6 5-4 7 3 7-7 4-1 8-8-1-5 6-5-4-5 4-5-6-8 1-1-8-7-4 3-7-4-7 6-5-1-8 8-1 2-7 7 3z"
      fill="#fff"
      stroke="#cbd5e1"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* face */}
    <ellipse cx="32" cy="35" rx="17" ry="15" fill="#a5e3f0" />
    <g className="motion-safe:animate-[migo-blink_4s_infinite]" style={{ transformOrigin: "32px 32px" }}>
      <circle cx="25" cy="32" r="3.5" fill="#0f172a" />
      <circle cx="39" cy="32" r="3.5" fill="#0f172a" />
      <circle cx="26.2" cy="30.8" r="1.1" fill="#fff" />
      <circle cx="40.2" cy="30.8" r="1.1" fill="#fff" />
    </g>
    <circle cx="20" cy="38" r="2.5" fill="#fda4af" />
    <circle cx="44" cy="38" r="2.5" fill="#fda4af" />
    <path d="M25 40q7 7 14 0z" fill="#0f172a" />
    <path d="M28 41l1.5 2.5L31 41zM33 41l1.5 2.5L36 41z" fill="#fff" />
  </svg>
);
