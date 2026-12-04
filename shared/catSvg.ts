import {
  BACKGROUND_BY_ID,
  CAT_BY_TYPE,
  CAT_CATALOG,
  CatSpecies,
  FARM_BACKGROUNDS,
  TIER_LABELS,
  computeCatTier,
} from "./cats.js";

export interface OwnedCatView {
  id: string;
  type: string;
  nickname?: string;
  level: number;
  exp: number;
  visible: boolean;
  dropRate: string;
  grade: "DEFAULT" | "COLLABORATOR" | "EVOLUTION";
  acquiredAt: string;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Returns inner <g> SVG pixel-art markup in a 32x32 coordinate space for any cat species.
 */
export function renderCatSpriteInnerMarkup(
  speciesOrType: CatSpecies | string,
  options: { animated?: boolean; uid?: string } = {}
): string {
  const species =
    typeof speciesOrType === "string"
      ? CAT_BY_TYPE[speciesOrType] ?? CAT_CATALOG[0]
      : speciesOrType;
  const { palette, pattern, accessory } = species;
  const anim = options.animated !== false;
  const uid = options.uid ?? species.type.toLowerCase();

  let patternMarkup = "";
  if (pattern === "tabby") {
    patternMarkup = `
      <rect x="13" y="8" width="2" height="3" fill="${palette.secondary}" />
      <rect x="16" y="8" width="1" height="2" fill="${palette.secondary}" />
      <rect x="18" y="8" width="2" height="3" fill="${palette.secondary}" />
      <rect x="10" y="18" width="3" height="2" fill="${palette.secondary}" />
      <rect x="19" y="18" width="3" height="2" fill="${palette.secondary}" />
      <rect x="11" y="21" width="2" height="2" fill="${palette.secondary}" />
      <rect x="19" y="21" width="2" height="2" fill="${palette.secondary}" />
    `;
  } else if (pattern === "tuxedo") {
    patternMarkup = `
      <rect x="13" y="14" width="6" height="3" fill="${palette.belly}" />
      <rect x="12" y="17" width="8" height="7" fill="${palette.belly}" />
      <rect x="10" y="25" width="3" height="2" fill="${palette.belly}" />
      <rect x="19" y="25" width="3" height="2" fill="${palette.belly}" />
    `;
  } else if (pattern === "calico") {
    patternMarkup = `
      <rect x="9" y="8" width="5" height="5" fill="${palette.secondary}" />
      <rect x="18" y="8" width="5" height="4" fill="${palette.belly}" />
      <rect x="18" y="17" width="5" height="5" fill="${palette.secondary}" />
      <rect x="9" y="19" width="4" height="4" fill="${palette.belly}" />
    `;
  } else if (pattern === "pointed") {
    patternMarkup = `
      <rect x="9" y="5" width="4" height="4" fill="${palette.secondary}" />
      <rect x="19" y="5" width="4" height="4" fill="${palette.secondary}" />
      <rect x="12" y="11" width="8" height="4" fill="${palette.secondary}" opacity="0.85" />
      <rect x="10" y="24" width="3" height="3" fill="${palette.secondary}" />
      <rect x="19" y="24" width="3" height="3" fill="${palette.secondary}" />
    `;
  } else if (pattern === "spotted") {
    patternMarkup = `
      <rect x="11" y="9" width="2" height="2" fill="${palette.secondary}" />
      <rect x="19" y="9" width="2" height="2" fill="${palette.secondary}" />
      <rect x="10" y="18" width="2" height="2" fill="${palette.secondary}" />
      <rect x="15" y="19" width="2" height="2" fill="${palette.secondary}" />
      <rect x="20" y="18" width="2" height="2" fill="${palette.secondary}" />
    `;
  } else if (pattern === "prism") {
    patternMarkup = `
      <rect x="9" y="17" width="14" height="3" fill="#4ad5e8" opacity="0.85" />
      <rect x="9" y="20" width="14" height="2" fill="#ffe747" opacity="0.9" />
      <rect x="9" y="22" width="14" height="2" fill="#58df8c" opacity="0.85" />
    `;
  }

  let accessoryBack = "";
  let accessoryFront = "";

  switch (accessory) {
    case "loaf-steam":
      accessoryFront = `
        <rect x="15" y="2" width="2" height="2" fill="#ff9147" opacity="0.85" />
        <rect x="18" y="1" width="2" height="2" fill="#ffe747" opacity="0.85" />
      `;
      break;
    case "ts-hoodie":
      accessoryFront = `
        <rect x="9" y="16" width="14" height="8" rx="1" fill="#3178c6" />
        <rect x="14" y="18" width="4" height="1" fill="#ffffff" />
        <rect x="15.5" y="18" width="1" height="4" fill="#ffffff" />
      `;
      break;
    case "witch-hat":
      accessoryFront = `
        <polygon points="16,1 10,8 22,8" fill="#3b1d6e" />
        <rect x="7" y="7" width="18" height="2" rx="1" fill="#6930c3" />
        <rect x="11" y="6" width="10" height="1.5" fill="#ffe747" />
      `;
      break;
    case "sakura":
      accessoryFront = `
        <rect x="20" y="5" width="4" height="4" rx="2" fill="#ff6fa5" />
        <rect x="21" y="6" width="2" height="2" fill="#ffe747" />
      `;
      break;
    case "python-scarf":
      accessoryFront = `
        <rect x="9" y="15" width="14" height="3" rx="1" fill="#3776ab" />
        <rect x="17" y="15" width="4" height="6" rx="1" fill="#ffd43b" />
      `;
      break;
    case "rust-goggles":
      accessoryFront = `
        <rect x="9" y="7" width="14" height="3" fill="#2d2926" />
        <rect x="10" y="7" width="5" height="3" fill="#4ad5e8" />
        <rect x="17" y="7" width="5" height="3" fill="#4ad5e8" />
      `;
      break;
    case "odd-sparkle":
      accessoryFront = `
        <polygon points="26,5 27,8 30,9 27,10 26,13 25,10 22,9 25,8" fill="#ffe747" />
      `;
      break;
    case "space-helmet":
      accessoryFront = `
        <circle cx="16" cy="11" r="9.5" fill="#4ad5e8" fill-opacity="0.16" stroke="#dab2ff" stroke-width="1.3" />
        <rect x="10" y="5" width="3" height="1.5" rx="0.7" fill="#ffffff" opacity="0.8" />
      `;
      break;
    case "crown":
      accessoryFront = `
        <polygon points="10,7 11,2 14,5 16,1 18,5 21,2 22,7" fill="#ffe747" stroke="#eb6928" stroke-width="0.7" />
        <rect x="15.2" y="4" width="1.6" height="1.6" fill="#ee5968" />
      `;
      break;
    case "prism-trail":
      accessoryBack = `
        <rect x="1" y="16" width="8" height="2" fill="#ee5968" opacity="0.9" />
        <rect x="0" y="18" width="9" height="2" fill="#ffe747" opacity="0.9" />
        <rect x="1" y="20" width="8" height="2" fill="#58df8c" opacity="0.9" />
        <rect x="2" y="22" width="7" height="2" fill="#51b1fb" opacity="0.9" />
      `;
      break;
    case "star-collar":
      accessoryFront = `
        <rect x="10" y="15" width="12" height="2" fill="#8200db" />
        <circle cx="16" cy="17.5" r="2" fill="#ffe747" />
      `;
      break;
    case "lion-mane":
      accessoryBack = `
        <rect x="6" y="5" width="20" height="14" rx="5" fill="#ee5968" />
        <rect x="7" y="6" width="18" height="12" rx="4" fill="#ff9147" />
      `;
      accessoryFront = `
        <polygon points="12,6 14,2 16,5 18,2 20,6" fill="#ffe747" />
      `;
      break;
    case "cyber-visor":
      accessoryFront = `
        <rect x="9" y="10" width="14" height="3.2" rx="1" fill="#4ad5e8" opacity="0.9" />
        <rect x="10" y="10.8" width="5" height="1" fill="#ffffff" />
      `;
      break;
  }

  const tailClass = anim ? `class="cat-tail-${uid}"` : "";
  const bodyClass = anim ? `class="cat-bob-${uid}"` : "";
  const blinkClass = anim ? `class="cat-blink-${uid}"` : "";

  const animStyles = anim
    ? `
    <style>
      @keyframes bob-${uid} {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-1.4px); }
      }
      @keyframes tail-${uid} {
        0%, 100% { transform: rotate(0deg); transform-origin: 23px 22px; }
        50% { transform: rotate(12deg); transform-origin: 23px 22px; }
      }
      @keyframes blink-${uid} {
        0%, 92%, 100% { transform: scaleY(1); transform-origin: 16px 12px; }
        95% { transform: scaleY(0.15); transform-origin: 16px 12px; }
      }
      .cat-bob-${uid} { animation: bob-${uid} 1.2s ease-in-out infinite; }
      .cat-tail-${uid} { animation: tail-${uid} 1.1s ease-in-out infinite; }
      .cat-blink-${uid} { animation: blink-${uid} 3.6s ease-in-out infinite; }
    </style>`
    : "";

  return `
    ${animStyles}
    <g ${bodyClass} shape-rendering="crispEdges">
      <ellipse cx="16" cy="28" rx="8" ry="1.8" fill="#190922" opacity="0.18" shape-rendering="auto" />
      ${accessoryBack}
      <g ${tailClass}>
        <rect x="22" y="20" width="4" height="2" fill="${palette.secondary}" />
        <rect x="25" y="17" width="2" height="4" fill="${palette.coat}" />
        <rect x="26" y="15" width="2" height="3" fill="${palette.secondary}" />
      </g>
      <!-- Body -->
      <rect x="9" y="16" width="14" height="9" fill="${palette.coat}" />
      <rect x="11" y="18" width="10" height="6" fill="${palette.belly}" opacity="0.55" />
      <!-- Paws -->
      <rect x="10" y="25" width="3" height="2.5" fill="${palette.coat}" />
      <rect x="14" y="25" width="2.5" height="2" fill="${palette.secondary}" />
      <rect x="19" y="25" width="3" height="2.5" fill="${palette.coat}" />
      <!-- Ears -->
      <polygon points="9,9 9,4 14,8" fill="${palette.coat}" shape-rendering="auto" />
      <polygon points="10,8 10,5.3 12.8,8" fill="${palette.earInner}" shape-rendering="auto" />
      <polygon points="23,9 23,4 18,8" fill="${palette.coat}" shape-rendering="auto" />
      <polygon points="22,8 22,5.3 19.2,8" fill="${palette.earInner}" shape-rendering="auto" />
      <!-- Head -->
      <rect x="8" y="8" width="16" height="9" fill="${palette.coat}" />
      <rect x="7" y="10" width="18" height="6" fill="${palette.coat}" />
      ${patternMarkup}
      <!-- Eyes, Blush & Whiskers -->
      <g ${blinkClass}>
        <rect x="11" y="11" width="2.2" height="2.4" fill="${palette.eyeLeft}" />
        <rect x="11.2" y="11.2" width="0.9" height="0.9" fill="#ffffff" />
        <rect x="18.8" y="11" width="2.2" height="2.4" fill="${palette.eyeRight}" />
        <rect x="19" y="11.2" width="0.9" height="0.9" fill="#ffffff" />
      </g>
      <rect x="9.5" y="13.5" width="2" height="1" fill="#ff8fb1" opacity="0.65" />
      <rect x="20.5" y="13.5" width="2" height="1" fill="#ff8fb1" opacity="0.65" />
      <rect x="15.2" y="13" width="1.6" height="1.2" fill="${palette.nose}" />
      <rect x="6" y="12" width="2" height="0.8" fill="#43423e" opacity="0.6" />
      <rect x="6" y="14" width="2" height="0.8" fill="#43423e" opacity="0.6" />
      <rect x="24" y="12" width="2" height="0.8" fill="#43423e" opacity="0.6" />
      <rect x="24" y="14" width="2" height="0.8" fill="#43423e" opacity="0.6" />
      ${accessoryFront}
    </g>
  `;
}

export function renderStandaloneCatSvg(
  speciesOrType: CatSpecies | string,
  size = 128
): string {
  const inner = renderCatSpriteInnerMarkup(speciesOrType, {
    animated: true,
    uid: "solo",
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">${inner}</svg>`;
}

/**
 * GitHub README Line Mode dynamic SVG badge:
 * One selected cat walks back and forth within custom width & height!
 */
export function renderLineModeSvg(params: {
  username: string;
  cat: OwnedCatView;
  width?: number;
  height?: number;
  showLabel?: boolean;
}): string {
  const width = Math.min(1200, Math.max(240, params.width ?? 600));
  const height = Math.min(300, Math.max(72, params.height ?? 110));
  const species = CAT_BY_TYPE[params.cat.type] ?? CAT_CATALOG[0];
  const tier = computeCatTier(params.cat.dropRate, params.cat.grade);
  const scale = Math.max(1.6, Math.min(3.2, (height - 26) / 32));
  const spritePx = Math.round(32 * scale);
  const maxTravel = Math.max(40, width - spritePx - 32);
  const yPos = Math.max(6, height - spritePx - 10);
  const duration = Math.max(7, Math.round(width / 55));

  const labelMarkup =
    params.showLabel !== false
      ? `
      <g transform="translate(8, -14)">
        <rect x="0" y="0" width="96" height="16" rx="8" fill="#190922" fill-opacity="0.85" stroke="${species.accentHex}" stroke-width="1" />
        <text x="48" y="11" text-anchor="middle" fill="#f8f7f2" font-family="Nunito Sans, system-ui, sans-serif" font-size="9.5" font-weight="700">
          ${escapeXml(species.nameKo)} · Lv.${params.cat.level}
        </text>
      </g>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(
    params.username
  )}'s GitGlow Line Cat">
  <style>
    @keyframes walk-across {
      0% { transform: translate(16px, ${yPos}px) scaleX(-1); }
      49.9% { transform: translate(${16 + maxTravel}px, ${yPos}px) scaleX(-1); }
      50% { transform: translate(${16 + maxTravel + spritePx}px, ${yPos}px) scaleX(1); }
      99.9% { transform: translate(${16 + spritePx}px, ${yPos}px) scaleX(1); }
      100% { transform: translate(16px, ${yPos}px) scaleX(-1); }
    }
    @keyframes counter-label {
      0%, 49.9% { transform: translate(${spritePx}px, 0px) scaleX(-1); }
      50%, 100% { transform: translate(0px, 0px) scaleX(1); }
    }
    .line-walker {
      animation: walk-across ${duration}s linear infinite;
    }
    .label-upright {
      animation: counter-label ${duration}s steps(1, end) infinite;
    }
  </style>
  <line x1="12" y1="${height - 8}" x2="${width - 12}" y2="${height - 8}" stroke="${species.accentHex}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="4 6" />
  <text x="${width - 14}" y="${height - 14}" text-anchor="end" fill="#7a7974" font-family="Nunito Sans, system-ui, sans-serif" font-size="10" font-weight="600">
    gitglow · @${escapeXml(params.username)} [${TIER_LABELS[tier]}]
  </text>
  <g class="line-walker">
    <g class="label-upright">
      ${labelMarkup}
    </g>
    <g transform="scale(${scale.toFixed(2)})">
      ${renderCatSpriteInnerMarkup(species, { animated: true, uid: "line" })}
    </g>
  </g>
</svg>`;
}

/**
 * GitHub README Farm Mode dynamic SVG badge:
 * Renders up to 30 visible cats wandering across the chosen farm background with user contribution stats!
 */
export function renderFarmModeSvg(params: {
  username: string;
  contributions: number;
  points?: number;
  backgroundId?: string;
  cats: OwnedCatView[];
  guildTitle?: string;
}): string {
  const width = 760;
  const height = 300;
  const bg =
    BACKGROUND_BY_ID[params.backgroundId ?? "TWILIGHT_CLOUD"] ??
    FARM_BACKGROUNDS[0];
  const visibleCats = params.cats.filter((c) => c.visible).slice(0, 30);
  const isDarkSky =
    bg.id === "TWILIGHT_CLOUD" || bg.id === "NEON_ROOFTOP";

  const starsMarkup = isDarkSky
    ? Array.from({ length: 24 })
        .map((_, idx) => {
          const sx = ((idx * 97 + 31) % (width - 40)) + 20;
          const sy = ((idx * 53 + 17) % 135) + 16;
          const r = idx % 3 === 0 ? 1.8 : 1.1;
          return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="#fff7dc" opacity="${(
            0.35 +
            (idx % 5) * 0.12
          ).toFixed(2)}" />`;
        })
        .join("")
    : "";

  const catWalkers = visibleCats
    .map((cat, idx) => {
      const species = CAT_BY_TYPE[cat.type] ?? CAT_CATALOG[0];
      const lane = idx % 3;
      const yBase = 178 + lane * 26;
      const startX = 36 + ((idx * 137) % 520);
      const travel = 90 + ((idx * 61) % 120);
      const endX = Math.min(width - 95, startX + travel);
      const dur = (7 + (idx % 6) * 1.7).toFixed(1);
      const uid = `f${idx}`;

      return `
      <g>
        <style>
          @keyframes farm-roam-${uid} {
            0% { transform: translate(${startX}px, ${yBase}px) scaleX(-1); }
            49.9% { transform: translate(${endX}px, ${yBase}px) scaleX(-1); }
            50% { transform: translate(${endX + 64}px, ${yBase}px) scaleX(1); }
            99.9% { transform: translate(${startX + 64}px, ${yBase}px) scaleX(1); }
            100% { transform: translate(${startX}px, ${yBase}px) scaleX(-1); }
          }
          @keyframes farm-tag-${uid} {
            0%, 49.9% { transform: translate(64px, -6px) scaleX(-1); }
            50%, 100% { transform: translate(0px, -6px) scaleX(1); }
          }
          .roam-${uid} { animation: farm-roam-${uid} ${dur}s ease-in-out infinite; }
          .tag-${uid} { animation: farm-tag-${uid} ${dur}s steps(1, end) infinite; }
        </style>
        <g class="roam-${uid}">
          <g class="tag-${uid}">
            <rect x="6" y="0" width="52" height="14" rx="7" fill="#190922" fill-opacity="0.78" />
            <text x="32" y="10" text-anchor="middle" fill="#f8f7f2" font-family="Nunito Sans, system-ui, sans-serif" font-size="8.5" font-weight="700">
              Lv.${cat.level}
            </text>
          </g>
          <g transform="scale(2)">
            ${renderCatSpriteInnerMarkup(species, { animated: true, uid })}
          </g>
        </g>
      </g>`;
    })
    .join("\n");

  const headerTitle = params.guildTitle
    ? `${params.guildTitle} · 길드 캣타워`
    : `@${params.username}'s Twilight Cat Sanctuary`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(
    headerTitle
  )}">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg.skyTop}" />
      <stop offset="72%" stop-color="${bg.skyBottom}" />
      <stop offset="100%" stop-color="${bg.groundFill}" />
    </linearGradient>
    <linearGradient id="groundGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${bg.accentCloud}" stop-opacity="0.42" />
      <stop offset="50%" stop-color="${bg.groundFill}" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#ff9147" stop-opacity="0.52" />
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="0" y="0" width="${width}" height="${height}" rx="20" />
    </clipPath>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="${width}" height="${height}" fill="url(#skyGrad)" />
    ${starsMarkup}
    <!-- Dusk Clouds -->
    <ellipse cx="120" cy="215" rx="145" ry="42" fill="${bg.accentCloud}" opacity="0.28" />
    <ellipse cx="390" cy="222" rx="190" ry="48" fill="#f788d2" opacity="0.24" />
    <ellipse cx="650" cy="212" rx="150" ry="44" fill="#ff9147" opacity="0.28" />
    <!-- Sanctuary Ground -->
    <rect x="0" y="210" width="${width}" height="90" fill="#f8f7f2" fill-opacity="${
      isDarkSky ? "0.14" : "0.68"
    }" />
    <rect x="0" y="210" width="${width}" height="90" fill="url(#groundGrad)" />
    <line x1="0" y1="210" x2="${width}" y2="210" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5" />

    <!-- Header Glass Pill -->
    <rect x="20" y="18" width="430" height="54" rx="14" fill="#190922" fill-opacity="0.72" stroke="#dab2ff" stroke-opacity="0.4" />
    <text x="38" y="41" fill="#ffffff" font-family="Georgia, serif" font-size="16" font-weight="500">
      ${escapeXml(headerTitle)}
    </text>
    <text x="38" y="59" fill="#dab2ff" font-family="Nunito Sans, system-ui, sans-serif" font-size="11.5" font-weight="600">
      GitHub Contributions: ${params.contributions.toLocaleString()} · Cats on Farm: ${
    visibleCats.length
  }/30
    </text>

    <!-- Brand Pill -->
    <rect x="${width - 166}" y="18" width="146" height="34" rx="17" fill="#ffffff" fill-opacity="0.92" />
    <circle cx="${width - 146}" cy="35" r="5" fill="#b26bf5" />
    <text x="${width - 133}" y="39" fill="#1d1d1c" font-family="Nunito Sans, system-ui, sans-serif" font-size="12" font-weight="700">
      gitglow · cats
    </text>

    <!-- Roaming Cats -->
    ${
      visibleCats.length > 0
        ? catWalkers
        : `<text x="${width / 2}" y="255" text-anchor="middle" fill="#ffffff" font-family="Nunito Sans, sans-serif" font-size="14" font-weight="600">아직 배치된 고양이가 없어요 — 첫 커밋 고양이를 입양해 보세요!</text>`
    }
  </g>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="19.25" stroke="#d8d6ce" stroke-opacity="0.55" stroke-width="1.5" />
</svg>`;
}
