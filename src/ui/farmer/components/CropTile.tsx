import { cropPhoto } from "@/ui/content/credits";

/** A crop photograph with its name; tapping asks its price (docs/03 screen 2). */
export function CropTile(props: { slug: string; nameHi: string; onPick: (slug: string) => void; disabled?: boolean }) {
  const photo = cropPhoto(props.slug);
  return (
    <button
      type="button"
      className="fa-tile"
      data-crop={props.slug}
      aria-label={`${props.nameHi} का भाव`}
      onClick={() => {
        if (!props.disabled) props.onPick(props.slug);
      }}
      aria-disabled={props.disabled}
    >
      {/* Plain img: fixed 192 px WebP files under 20 KB; next/image would add JavaScript to /app. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={photo} alt="" width={192} height={192} decoding="async" /> : <img alt="" width={192} height={192} />}
      <span>{props.nameHi}</span>
    </button>
  );
}
