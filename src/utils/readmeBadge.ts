import { renderFarmModeSvg, renderLineModeSvg } from "../../shared/catSvg";
import { UserProfile, toSvgDataUri } from "../types";

export interface ReadmeBadgeConfig {
  mode: "FARM" | "LINE";
  previewTheme: string;
  selectedPetId?: string;
  lineWidth?: number;
  lineHeight?: number;
  showLabel?: boolean;
  farmCacheBust?: number;
}

export function buildReadmeBadgeBundle(
  user: UserProfile | null,
  config: ReadmeBadgeConfig
) {
  const activeUsername = user?.username ?? "nyan-architect";
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  const lineWidth = config.lineWidth ?? 640;
  const lineHeight = config.lineHeight ?? 116;
  const showLabel = config.showLabel ?? true;
  const farmCacheBust = config.farmCacheBust ?? 1;

  const lineQuery = new URLSearchParams({
    width: String(lineWidth),
    height: String(lineHeight),
    label: String(showLabel),
  });
  if (config.selectedPetId) {
    lineQuery.set("petId", config.selectedPetId);
  }
  if (user?.renderToken) {
    lineQuery.set("s", user.renderToken);
  }

  const farmQuery = new URLSearchParams({
    theme: config.previewTheme,
  });
  if (user?.renderToken) {
    farmQuery.set("s", user.renderToken);
  }

  const relativeUrl =
    config.mode === "LINE"
      ? `/api/render/line/${encodeURIComponent(activeUsername)}?${lineQuery.toString()}`
      : `/api/render/farm/${encodeURIComponent(activeUsername)}?${farmQuery.toString()}`;

  const fullBadgeUrl = `${origin}${relativeUrl}`;

  const livePreviewSrc = (() => {
    if (!user) {
      return `${relativeUrl}&cb=${farmCacheBust}`;
    }
    if (config.mode === "LINE") {
      const selectedCat =
        user.cats.find((c) => c.id === config.selectedPetId) ??
        user.cats.find((c) => c.visible) ??
        user.cats[0];
      if (!selectedCat) return `${relativeUrl}&cb=${farmCacheBust}`;
      return toSvgDataUri(
        renderLineModeSvg({
          username: user.username,
          cat: selectedCat,
          width: lineWidth,
          height: lineHeight,
          showLabel,
        })
      );
    }
    return toSvgDataUri(
      renderFarmModeSvg({
        username: user.username,
        contributions: user.contributions,
        points: user.points,
        backgroundId: config.previewTheme,
        cats: user.cats,
      })
    );
  })();

  const htmlSnippet =
    config.mode === "LINE"
      ? `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="${lineWidth}" height="${lineHeight}" alt="${activeUsername}'s GitCat Line" />\n</a>`
      : `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="760" height="300" alt="${activeUsername}'s GitCat Sanctuary" />\n</a>`;

  const markdownSnippet = `[![${activeUsername}'s GitCat](${fullBadgeUrl})](${origin})`;

  return {
    activeUsername,
    origin,
    relativeUrl,
    fullBadgeUrl,
    livePreviewSrc,
    htmlSnippet,
    markdownSnippet,
  };
}
