import React, { useId } from "react";
import {
  CAT_BY_TYPE,
  CAT_CATALOG,
  TIER_LABELS,
  computeCatTier,
} from "../../shared/cats";
import { renderCatSpriteInnerMarkup } from "../../shared/catSvg";

export function CatAvatar({
  type,
  size = 84,
  animated = true,
}: {
  type: string;
  size?: number;
  animated?: boolean;
}) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const species = CAT_BY_TYPE[type] ?? CAT_CATALOG[0];
  const inner = renderCatSpriteInnerMarkup(species, {
    animated,
    uid: `ui${rawId}`,
  });

  const isLong = species.type === "LONG_CALICO_CAT";

  return (
    <svg
      width={size}
      height={Math.round(size * (isLong ? 0.5 : 0.84))}
      viewBox={isLong ? "0 0 168 84" : "0 0 100 84"}
      fill="none"
      aria-label={species.nameKo}
      style={{ flexShrink: 0, overflow: "visible", maxWidth: "100%" }}
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}

export function TierBadge({
  dropRate,
  grade,
}: {
  dropRate: string;
  grade: "DEFAULT" | "COLLABORATOR" | "EVOLUTION";
}) {
  const tier = computeCatTier(dropRate, grade);
  const cls = tier === "EVOLUTION" ? "tier-EVO" : `tier-${tier}`;
  return <span className={`tier-pill ${cls}`}>{TIER_LABELS[tier]}</span>;
}
