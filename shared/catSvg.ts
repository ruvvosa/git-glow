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
 * Renders a chubby, glossy 3D vinyl/clay-toy style cat inside a 0..32 viewBox
 * (using smooth rounded bezier/ellipse shapes, radial specular highlights, boba eyes, and rosy cheeks!).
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
  const uid = (options.uid ?? species.type.toLowerCase()).replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );

  let patternMarkup = "";
  if (pattern === "tabby") {
    patternMarkup = `
      <rect x="14.6" y="6.2" width="2.8" height="1.3" rx="0.65" fill="${palette.secondary}" opacity="0.78" />
      <rect x="15.1" y="8.0" width="1.8" height="1.1" rx="0.55" fill="${palette.secondary}" opacity="0.72" />
      <path d="M8.2 12.5 Q10.2 12.1 9.8 13.4" stroke="${palette.secondary}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.65" />
      <path d="M23.8 12.5 Q21.8 12.1 22.2 13.4" stroke="${palette.secondary}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.65" />
    `;
  } else if (pattern === "tuxedo") {
    patternMarkup = `
      <ellipse cx="16" cy="15.8" rx="4.5" ry="3.2" fill="${palette.belly}" />
      <ellipse cx="16" cy="22.5" rx="4.8" ry="4.1" fill="${palette.belly}" />
    `;
  } else if (pattern === "calico") {
    patternMarkup = `
      <circle cx="10.5" cy="9.5" r="3.4" fill="${palette.secondary}" opacity="0.92" />
      <circle cx="21.4" cy="9.8" r="3.0" fill="${palette.belly}" opacity="0.88" />
      <circle cx="20.6" cy="21.2" r="2.8" fill="${palette.secondary}" opacity="0.9" />
    `;
  } else if (pattern === "pointed") {
    patternMarkup = `
      <ellipse cx="16" cy="13.8" rx="4.4" ry="2.9" fill="${palette.secondary}" opacity="0.82" />
    `;
  } else if (pattern === "spotted") {
    patternMarkup = `
      <circle cx="11.2" cy="9.2" r="1.3" fill="${palette.secondary}" opacity="0.75" />
      <circle cx="20.8" cy="9.2" r="1.3" fill="${palette.secondary}" opacity="0.75" />
      <circle cx="11.5" cy="21.5" r="1.4" fill="${palette.secondary}" opacity="0.75" />
      <circle cx="20.5" cy="21.5" r="1.4" fill="${palette.secondary}" opacity="0.75" />
    `;
  } else if (pattern === "prism") {
    patternMarkup = `
      <ellipse cx="16" cy="21.8" rx="6.2" ry="2.2" fill="#30E3FF" opacity="0.55" />
      <ellipse cx="16" cy="23.4" rx="5.6" ry="1.8" fill="#FFE747" opacity="0.65" />
    `;
  }

  let accessoryBack = "";
  let accessoryFront = "";

  switch (accessory) {
    case "loaf-steam":
      accessoryFront = `
        <circle cx="16" cy="3.2" r="1.5" fill="#FF8E6E" opacity="0.9" />
        <circle cx="19.2" cy="2.2" r="1.1" fill="#FFD43B" opacity="0.9" />
      `;
      break;
    case "ts-hoodie":
      accessoryFront = `
        <rect x="9.4" y="18.2" width="13.2" height="7.4" rx="3.7" fill="#2F80ED" />
        <polygon points="16,19.8 18.2,21.9 16,24.0 13.8,21.9" fill="#8BE9FD" />
        <circle cx="16" cy="21.9" r="0.9" fill="#FFFFFF" />
      `;
      break;
    case "witch-hat":
      accessoryFront = `
        <path d="M16 0.8 L10.2 7.5 L21.8 7.5 Z" fill="#5B34D6" />
        <ellipse cx="16" cy="7.5" rx="8.4" ry="1.8" fill="#7B52F4" />
        <rect x="12.2" y="6.1" width="7.6" height="1.3" rx="0.6" fill="#FFE047" />
      `;
      break;
    case "sakura":
      accessoryFront = `
        <g transform="translate(21.5, 6.2)">
          <circle cx="0" cy="-1.6" r="1.6" fill="#FF7EB6" />
          <circle cx="1.6" cy="-0.3" r="1.6" fill="#FF7EB6" />
          <circle cx="1.0" cy="1.5" r="1.6" fill="#FF7EB6" />
          <circle cx="-1.0" cy="1.5" r="1.6" fill="#FF7EB6" />
          <circle cx="-1.6" cy="-0.3" r="1.6" fill="#FF7EB6" />
          <circle cx="0" cy="0" r="1.2" fill="#FFE747" />
        </g>
      `;
      break;
    case "python-scarf":
      accessoryFront = `
        <rect x="9.6" y="17.2" width="12.8" height="3.0" rx="1.5" fill="#3776AB" />
        <rect x="17.2" y="17.8" width="3.4" height="5.2" rx="1.6" fill="#FFD43B" />
      `;
      break;
    case "rust-goggles":
      accessoryFront = `
        <rect x="8.8" y="6.8" width="14.4" height="3.2" rx="1.6" fill="#3A2E2B" />
        <circle cx="12.6" cy="8.4" r="2.2" fill="#30E3FF" stroke="#FFFFFF" stroke-width="0.7" />
        <circle cx="19.4" cy="8.4" r="2.2" fill="#30E3FF" stroke="#FFFFFF" stroke-width="0.7" />
      `;
      break;
    case "odd-sparkle":
      accessoryFront = `
        <path d="M25.5 4.2 L26.4 6.6 L28.8 7.5 L26.4 8.4 L25.5 10.8 L24.6 8.4 L22.2 7.5 L24.6 6.6 Z" fill="#FFD43B" />
      `;
      break;
    case "space-helmet":
      accessoryFront = `
        <circle cx="16" cy="11.8" r="9.8" fill="#56CCF2" fill-opacity="0.16" stroke="#8BE9FD" stroke-width="1.2" />
        <ellipse cx="12" cy="6.6" rx="2.6" ry="1.1" transform="rotate(-24 12 6.6)" fill="#FFFFFF" opacity="0.75" />
      `;
      break;
    case "crown":
      accessoryFront = `
        <path d="M10.5 6.8 L11.4 2.2 L14.1 4.8 L16 1.4 L17.9 4.8 L20.6 2.2 L21.5 6.8 Z" fill="#FFD43B" stroke="#FF8E3C" stroke-width="0.7" stroke-linejoin="round" />
        <circle cx="16" cy="4.8" r="1.0" fill="#FF5D9E" />
      `;
      break;
    case "prism-trail":
      accessoryBack = `
        <ellipse cx="16" cy="18" rx="12" ry="8" fill="none" stroke="#FFE047" stroke-width="2.2" transform="rotate(-14 16 18)" />
      `;
      break;
    case "star-collar":
      accessoryFront = `
        <rect x="10.2" y="17.2" width="11.6" height="2.2" rx="1.1" fill="#FF5D9E" />
        <circle cx="16" cy="19.2" r="1.8" fill="#FFE047" />
      `;
      break;
    case "lion-mane":
      accessoryBack = `
        <circle cx="16" cy="12.2" r="10.2" fill="#FF7A45" />
        <circle cx="16" cy="12.2" r="8.9" fill="#FFA94D" />
      `;
      accessoryFront = `
        <path d="M12.5 5.8 L14.2 2.4 L16 4.8 L17.8 2.4 L19.5 5.8 Z" fill="#FFE047" />
      `;
      break;
    case "cyber-visor":
      accessoryFront = `
        <rect x="8.6" y="10.4" width="14.8" height="3.8" rx="1.9" fill="#30E3FF" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="0.6" />
        <rect x="10.4" y="11.3" width="4.4" height="1.0" rx="0.5" fill="#FFFFFF" />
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
        0%, 100% { transform: translateY(0px) scale(1, 1); }
        50% { transform: translateY(-1.6px) scale(1.02, 0.98); transform-origin: 16px 26px; }
      }
      @keyframes tail-${uid} {
        0%, 100% { transform: rotate(-6deg); transform-origin: 22px 23px; }
        50% { transform: rotate(16deg); transform-origin: 22px 23px; }
      }
      @keyframes blink-${uid} {
        0%, 91%, 100% { transform: scaleY(1); transform-origin: 16px 13px; }
        95% { transform: scaleY(0.12); transform-origin: 16px 13px; }
      }
      .cat-bob-${uid} { animation: bob-${uid} 1.5s ease-in-out infinite; }
      .cat-tail-${uid} { animation: tail-${uid} 1.2s ease-in-out infinite; }
      .cat-blink-${uid} { animation: blink-${uid} 3.8s ease-in-out infinite; }
    </style>`
    : "";

  return `
    ${animStyles}
    <defs>
      <radialGradient id="clayHead-${uid}" cx="35%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.45" />
        <stop offset="35%" stop-color="${palette.coat}" stop-opacity="1" />
        <stop offset="100%" stop-color="${palette.secondary}" stop-opacity="0.95" />
      </radialGradient>
    </defs>
    <ellipse cx="16" cy="28.6" rx="8.2" ry="2.1" fill="#FF8E6E" opacity="0.22" />
    <g ${bodyClass}>
      ${accessoryBack}
      <!-- Squishy 3D Tail -->
      <g ${tailClass}>
        <path d="M21.5 23.5 C26.2 23.2, 28.2 18.8, 26.2 16.4" stroke="${palette.coat}" stroke-width="3.4" stroke-linecap="round" fill="none" />
        <circle cx="26.2" cy="16.4" r="1.8" fill="${palette.secondary}" />
      </g>
      <!-- Chubby Body -->
      <rect x="9.4" y="17.2" width="13.2" height="9.6" rx="5.8" fill="${palette.coat}" />
      <rect x="9.4" y="17.2" width="13.2" height="9.6" rx="5.8" fill="url(#clayHead-${uid})" opacity="0.65" />
      <ellipse cx="16" cy="22.4" rx="4.4" ry="3.4" fill="${palette.belly}" opacity="0.88" />
      <!-- Cute Collar -->
      <rect x="10.6" y="17.3" width="10.8" height="2.0" rx="1.0" fill="#FF6B4A" />
      <circle cx="16" cy="19.1" r="1.3" fill="#FFD43B" />
      <!-- Jellybean Paws -->
      <ellipse cx="12.2" cy="26.8" rx="2.4" ry="1.7" fill="${palette.belly}" />
      <ellipse cx="19.8" cy="26.8" rx="2.4" ry="1.7" fill="${palette.belly}" />
      <!-- Rounded Plush Ears -->
      <path d="M8.4 11.2 C7.4 6.0, 9.2 4.2, 13.8 7.4 Z" fill="${palette.coat}" stroke="${palette.coat}" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M9.5 10.2 C9.0 7.0, 10.0 5.9, 12.6 7.9 Z" fill="${palette.earInner}" />
      <path d="M23.6 11.2 C24.6 6.0, 22.8 4.2, 18.2 7.4 Z" fill="${palette.coat}" stroke="${palette.coat}" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M22.5 10.2 C23.0 7.0, 22.0 5.9, 19.4 7.9 Z" fill="${palette.earInner}" />
      <!-- Plump 3D Vinyl Head -->
      <rect x="7.0" y="6.6" width="18.0" height="12.6" rx="6.3" fill="${palette.coat}" />
      <rect x="7.0" y="6.6" width="18.0" height="12.6" rx="6.3" fill="url(#clayHead-${uid})" opacity="0.72" />
      <!-- 3D Glossy Specular Highlight on Forehead -->
      <ellipse cx="12.2" cy="9.0" rx="3.0" ry="1.2" transform="rotate(-18 12.2 9.0)" fill="#FFFFFF" opacity="0.52" />
      ${patternMarkup}
      <!-- Big Glossy Boba Eyes -->
      <g ${blinkClass}>
        <circle cx="12.2" cy="13.0" r="2.15" fill="#1F2338" />
        <circle cx="12.2" cy="13.0" r="1.55" fill="${palette.eyeLeft}" />
        <circle cx="12.2" cy="13.0" r="0.95" fill="#1F2338" />
        <circle cx="11.5" cy="12.2" r="0.68" fill="#FFFFFF" />
        <circle cx="12.9" cy="13.6" r="0.32" fill="#FFFFFF" />

        <circle cx="19.8" cy="13.0" r="2.15" fill="#1F2338" />
        <circle cx="19.8" cy="13.0" r="1.55" fill="${palette.eyeRight}" />
        <circle cx="19.8" cy="13.0" r="0.95" fill="#1F2338" />
        <circle cx="19.1" cy="12.2" r="0.68" fill="#FFFFFF" />
        <circle cx="20.5" cy="13.6" r="0.32" fill="#FFFFFF" />
      </g>
      <!-- Soft Airbrushed Rosy Cheeks -->
      <ellipse cx="9.6" cy="14.9" rx="1.8" ry="1.05" fill="#FF7597" opacity="0.58" />
      <ellipse cx="22.4" cy="14.9" rx="1.8" ry="1.05" fill="#FF7597" opacity="0.58" />
      <!-- Cute Snout, Pink Blep Tongue & W Mouth -->
      <ellipse cx="16" cy="14.9" rx="2.4" ry="1.6" fill="#FFFFFF" opacity="0.88" />
      <ellipse cx="16" cy="14.0" rx="1.0" ry="0.72" fill="${palette.nose}" />
      <path d="M16 15.1 Q16 16.6 16.9 16.2" fill="#FF6B8B" />
      <path d="M14.5 14.9 Q15.3 15.8 16 14.8 Q16.7 15.8 17.5 14.9" stroke="#3B2E38" stroke-width="0.75" stroke-linecap="round" fill="none" />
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
 * Cute chubby 3D cat strolling along a soft pastel track!
 */
export function renderLineModeSvg(params: {
  username: string;
  cat: OwnedCatView;
  width?: number;
  height?: number;
  showLabel?: boolean;
}): string {
  const width = Math.min(1200, Math.max(240, params.width ?? 600));
  const height = Math.min(300, Math.max(76, params.height ?? 116));
  const species = CAT_BY_TYPE[params.cat.type] ?? CAT_CATALOG[0];
  const tier = computeCatTier(params.cat.dropRate, params.cat.grade);
  const scale = Math.max(1.7, Math.min(3.3, (height - 26) / 32));
  const spritePx = Math.round(32 * scale);
  const maxTravel = Math.max(40, width - spritePx - 36);
  const yPos = Math.max(8, height - spritePx - 10);
  const duration = Math.max(7, Math.round(width / 55));

  const labelMarkup =
    params.showLabel !== false
      ? `
      <g transform="translate(4, -15)">
        <rect x="0" y="0" width="104" height="18" rx="9" fill="#FF6B4A" />
        <text x="52" y="12.5" text-anchor="middle" fill="#FFFFFF" font-family="Nunito, system-ui, sans-serif" font-size="9.8" font-weight="800">
          ${escapeXml(species.nameKo)} · Lv.${params.cat.level}
        </text>
      </g>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(
    params.username
  )}'s GitGlow Line Cat">
  <style>
    @keyframes walk-across {
      0% { transform: translate(18px, ${yPos}px) scaleX(-1); }
      49.9% { transform: translate(${18 + maxTravel}px, ${yPos}px) scaleX(-1); }
      50% { transform: translate(${18 + maxTravel + spritePx}px, ${yPos}px) scaleX(1); }
      99.9% { transform: translate(${18 + spritePx}px, ${yPos}px) scaleX(1); }
      100% { transform: translate(18px, ${yPos}px) scaleX(-1); }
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
  <rect x="6" y="${height - 14}" width="${width - 12}" height="8" rx="4" fill="#FFE8DC" />
  <text x="${width - 16}" y="${height - 20}" text-anchor="end" fill="#FF7452" font-family="Nunito, system-ui, sans-serif" font-size="10.5" font-weight="800">
    🐾 gitglow · @${escapeXml(params.username)} [${TIER_LABELS[tier]}]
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
 * Soft pastel claymorphic playground with chubby 3D cats!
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

  // Map themes to warm cute pastel skies by default unless midnight rooftop selected
  const isWarmDefault = bg.id === "TWILIGHT_CLOUD";
  const skyTop = isWarmDefault ? "#FFF7F2" : bg.skyTop;
  const skyBottom = isWarmDefault ? "#FFE5D6" : bg.skyBottom;
  const lawnTop = isWarmDefault ? "#FFD2BA" : bg.groundFill;

  const catWalkers = visibleCats
    .map((cat, idx) => {
      const species = CAT_BY_TYPE[cat.type] ?? CAT_CATALOG[0];
      const lane = idx % 3;
      const yBase = 172 + lane * 27;
      const startX = 52 + ((idx * 137) % 500);
      const travel = 90 + ((idx * 61) % 120);
      const endX = Math.min(width - 95, startX + travel);
      const dur = (7 + (idx % 6) * 1.6).toFixed(1);
      const uid = `f${idx}`;

      return `
      <g>
        <style>
          @keyframes farm-roam-${uid} {
            0% { transform: translate(${startX}px, ${yBase}px) scaleX(-1); }
            49.9% { transform: translate(${endX}px, ${yBase}px) scaleX(-1); }
            50% { transform: translate(${endX + 68}px, ${yBase}px) scaleX(1); }
            99.9% { transform: translate(${startX + 68}px, ${yBase}px) scaleX(1); }
            100% { transform: translate(${startX}px, ${yBase}px) scaleX(-1); }
          }
          @keyframes farm-tag-${uid} {
            0%, 49.9% { transform: translate(68px, -7px) scaleX(-1); }
            50%, 100% { transform: translate(0px, -7px) scaleX(1); }
          }
          .roam-${uid} { animation: farm-roam-${uid} ${dur}s ease-in-out infinite; }
          .tag-${uid} { animation: farm-tag-${uid} ${dur}s steps(1, end) infinite; }
        </style>
        <g class="roam-${uid}">
          <g class="tag-${uid}">
            <rect x="8" y="0" width="52" height="15" rx="7.5" fill="#FFFFFF" stroke="#FF8E6E" stroke-width="1.2" />
            <text x="34" y="10.5" text-anchor="middle" fill="#1F2756" font-family="Nunito, system-ui, sans-serif" font-size="8.8" font-weight="800">
              Lv.${cat.level}
            </text>
          </g>
          <g transform="scale(2.12)">
            ${renderCatSpriteInnerMarkup(species, { animated: true, uid })}
          </g>
        </g>
      </g>`;
    })
    .join("\n");

  const headerTitle = params.guildTitle
    ? `${params.guildTitle} · 길드 냥이 라운지`
    : `@${params.username}'s Cozy Cat Sanctuary`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(
    headerTitle
  )}">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}" />
      <stop offset="72%" stop-color="${skyBottom}" />
      <stop offset="100%" stop-color="${lawnTop}" />
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="0" y="0" width="${width}" height="${height}" rx="26" />
    </clipPath>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect width="${width}" height="${height}" fill="url(#skyGrad)" />
    <!-- Fluffy Pastel Clouds & Toy Balls -->
    <circle cx="640" cy="78" r="56" fill="#FFD6C4" opacity="0.45" />
    <ellipse cx="140" cy="208" rx="165" ry="44" fill="#FFFFFF" opacity="0.65" />
    <ellipse cx="420" cy="214" rx="200" ry="48" fill="#FFEFE7" opacity="0.78" />
    <ellipse cx="670" cy="206" rx="150" ry="42" fill="#FFFFFF" opacity="0.65" />

    <!-- Cushioned Play Mat -->
    <rect x="0" y="206" width="${width}" height="94" fill="${lawnTop}" fill-opacity="0.58" />
    <circle cx="712" cy="264" r="10" fill="#FF6B4A" opacity="0.85" />
    <circle cx="44" cy="272" r="8" fill="#8AD82B" opacity="0.85" />
    <circle cx="686" cy="276" r="6" fill="#30E3FF" opacity="0.85" />

    <!-- Cute White Pill Header -->
    <rect x="20" y="18" width="440" height="56" rx="20" fill="#FFFFFF" fill-opacity="0.94" />
    <circle cx="46" cy="46" r="14" fill="#FFE8DC" />
    <text x="46" y="51" text-anchor="middle" font-size="14">🐾</text>
    <text x="68" y="42" fill="#1F2756" font-family="Nunito, system-ui, sans-serif" font-size="15.5" font-weight="900">
      ${escapeXml(headerTitle)}
    </text>
    <text x="68" y="59" fill="#FF6B4A" font-family="Nunito, system-ui, sans-serif" font-size="11.5" font-weight="800">
      GitHub Commits: ${params.contributions.toLocaleString()} · Playing Cats: ${
    visibleCats.length
  }/30
    </text>

    <!-- Candy Badge Top-Right -->
    <rect x="${width - 158}" y="20" width="138" height="36" rx="18" fill="#FF6B4A" />
    <text x="${width - 89}" y="42.5" text-anchor="middle" fill="#FFFFFF" font-family="Nunito, system-ui, sans-serif" font-size="12.5" font-weight="900">
      gitglow care ♥
    </text>

    <!-- Roaming Chubby 3D Cats -->
    ${
      visibleCats.length > 0
        ? catWalkers
        : `<text x="${width / 2}" y="255" text-anchor="middle" fill="#1F2756" font-family="Nunito, sans-serif" font-size="14" font-weight="800">아직 산책 중인 고양이가 없어요 — 첫 커밋 고양이를 맞이해 보세요!</text>`
    }
  </g>
</svg>`;
}
