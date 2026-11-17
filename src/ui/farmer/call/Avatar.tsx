import { WaveGlyph } from "./glyphs";

/**
 * The agent's face (D47): a navy circle in a white rim, sown with maize grain, a voice wave on it.
 * `rings` adds the dotted maize rings of an incoming call (the start screen, the story's first scene).
 */
export function AgentAvatar({ size = "md", rings = false }: { size?: "sm" | "md" | "lg"; rings?: boolean }) {
  return (
    <span className="fa-avatar" data-size={size} data-rings={rings ? "true" : "false"} aria-hidden="true">
      <WaveGlyph />
    </span>
  );
}

/**
 * The people on a call, as drawn faces in circles (D47), until photographs taken with consent
 * replace them (docs/03 "After launch"). Flat fills in the site's colours, no outline style of their own.
 */
export function Face({ who }: { who: "farmer" | "buyer" }) {
  return (
    <span className="fa-face" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <rect width="64" height="64" fill="#fff3d1" />
        {who === "farmer" ? (
          <>
            <path d="M8 66c2-15 11-21 24-21s22 6 24 21z" fill="#f6f1e4" stroke="#0a2a73" strokeWidth="2.5" />
            <circle cx="32" cy="31" r="11.5" fill="#b9784a" />
            <path d="M19 27c1-11 25-13 26 0-4-3-8-4-13-4s-9 1-13 4z" fill="#f28c1b" stroke="#0a2a73" strokeWidth="2" />
            <circle cx="28" cy="30" r="1.4" fill="#2a1a10" />
            <circle cx="36" cy="30" r="1.4" fill="#2a1a10" />
            <path d="M27 35c3 2.2 7 2.2 10 0" stroke="#2a1a10" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M8 66c2-15 11-21 24-21s22 6 24 21z" fill="#3f7cf2" stroke="#0a2a73" strokeWidth="2.5" />
            <circle cx="32" cy="31" r="11.5" fill="#a96a40" />
            <path d="M20 28c0-10 24-10 24 0z" fill="#0a2a73" />
            <circle cx="28" cy="31" r="1.4" fill="#2a1a10" />
            <circle cx="36" cy="31" r="1.4" fill="#2a1a10" />
            <path d="M28 36c2.5 1.6 5.5 1.6 8 0" stroke="#2a1a10" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
      </svg>
    </span>
  );
}
