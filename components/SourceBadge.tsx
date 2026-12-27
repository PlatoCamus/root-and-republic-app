import Link from "next/link";
import {
  guideHref,
  sourceLabel,
  type GuideType,
  type IngredientSource,
} from "@/lib/apothecary";

type SourceBadgeProps = {
  source?: IngredientSource;
  guideSlug?: string;
  guideType?: GuideType;
};

export function SourceBadge({ source, guideSlug, guideType }: SourceBadgeProps) {
  if (!source) {
    return null;
  }
  const href = guideHref(guideType, guideSlug);
  const className =
    "inline-flex items-center rounded-full border border-line bg-recessed px-2 py-0.5 font-display text-[10px] uppercase tracking-[0.14em] text-muted";
  if (href && (source === "forageable" || source === "growable")) {
    return (
      <Link href={href} className={`${className} hover:border-brass hover:text-brass`}>
        {sourceLabel(source)}
      </Link>
    );
  }
  return <span className={className}>{sourceLabel(source)}</span>;
}
