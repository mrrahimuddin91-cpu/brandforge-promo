// SVG placeholder art for a lanyard — no photos, no hotlinked images.
// Renders two straps, a clip and a badge holder in the product colour.

export default function LanyardArt({
  colour,
  label,
  className = "",
}: {
  colour: string;
  label: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-label={label}
      className={className}
    >
      <rect width="400" height="260" fill="#f1f5f9" />
      <circle cx="200" cy="52" r="34" fill="none" stroke={colour} strokeWidth="16" />
      <path d="M168 62 L118 218" stroke={colour} strokeWidth="26" strokeLinecap="round" />
      <path d="M232 62 L282 218" stroke={colour} strokeWidth="26" strokeLinecap="round" />
      <path d="M168 62 L118 218" stroke="#ffffff" strokeWidth="26" strokeLinecap="round" strokeDasharray="2 26" opacity="0.55" />
      <path d="M232 62 L282 218" stroke="#ffffff" strokeWidth="26" strokeLinecap="round" strokeDasharray="2 26" opacity="0.55" />
      <rect x="96" y="200" width="44" height="38" rx="6" fill="#334155" />
      <rect x="260" y="200" width="44" height="38" rx="6" fill="#334155" />
      <rect x="150" y="196" width="100" height="52" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="162" y="208" width="76" height="10" rx="5" fill={colour} />
      <rect x="162" y="226" width="52" height="8" rx="4" fill="#94a3b8" />
      <text x="200" y="152" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f2a44" fontFamily="sans-serif">
        BRANDFORGE
      </text>
    </svg>
  );
}
