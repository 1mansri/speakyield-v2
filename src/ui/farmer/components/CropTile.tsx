import { cropPhoto } from "@/ui/content/credits";

/**
 * A crop as a reply chip (D47): the photograph in a maize ring with the crop's name under it; tapping
 * asks its price (screen 2). Four fit across a 320 px phone; names are short (फूलगोभी, the longest,
 * is 61 px at 16 px).
 */
export function CropTile(props: { slug: string; nameHi: string; onPick: (slug: string) => void; disabled?: boolean }) {
  const photo = cropPhoto(props.slug);
  return (
    <button
      type="button"
      className="fa-chip"
      data-crop={props.slug}
      aria-label={`${props.nameHi} का भाव`}
      onClick={() => {
        if (!props.disabled) props.onPick(props.slug);
      }}
      aria-disabled={props.disabled}
    >
      <span className="fa-chip-photo">
        {/* Plain img: fixed 192 px WebP files under 20 KB; next/image would add JavaScript to /app. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="" width={96} height={96} decoding="async" /> : null}
      </span>
      <span className="fa-chip-name">{props.nameHi}</span>
    </button>
  );
}
