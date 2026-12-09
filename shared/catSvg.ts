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

interface LoafStyleSpec {
  base: string;
  patch1?: string;
  patch2?: string;
  stripes?: string;
  tailTip?: string;
  earInner?: string;
  eyeColor?: string;
  eyeStroke?: boolean;
  marking:
    | "pure-white"
    | "calico"
    | "ginger-tabby"
    | "ragdoll-bicolor"
    | "charcoal-fleck"
    | "cow-patch"
    | "siamese-mask"
    | "black-gold"
    | "silver-tabby"
    | "milktea-solid"
    | "tuxedo-blaze"
    | "peach-bib"
    | "Russian-tabby"
    | "butter-bib"
    | "grey-eye-patch"
    | "prism-calico"
    | "aurora-veil"
    | "long-calico";
  doodleProp?:
    | "none"
    | "sprout"
    | "flower"
    | "crown"
    | "witch-hat"
    | "helmet"
    | "scarf"
    | "cap"
    | "star"
    | "mane"
    | "antenna"
    | "beret"
    | "halo"
    | "sakura-crown"
    | "aurora-crown";
}

const LOAF_SPECS: Record<string, LoafStyleSpec> = {
  // Row 1 Col 3: Classic Ginger Tabby Loaf
  CHEESE_CAT: {
    base: "#FDD18E",
    stripes: "#DE9846",
    tailTip: "#DE9846",
    marking: "ginger-tabby",
    doodleProp: "none",
  },
  // Row 5 Col 3/4: Tuxedo Charcoal + White Blaze
  TUXEDO_CAT: {
    base: "#48484C",
    patch1: "#FFFFFF",
    tailTip: "#353538",
    marking: "tuxedo-blaze",
    doodleProp: "none",
  },
  // Row 1 Col 2: Classic Calico Loaf
  CALICO_CAT: {
    base: "#FFFFFF",
    patch1: "#4E4D52",
    patch2: "#FAC07A",
    tailTip: "#4E4D52",
    marking: "calico",
    doodleProp: "none",
  },
  // Row 3 Col 3: Silver Mackerel Tabby Loaf
  MACKEREL_CAT: {
    base: "#CFD2D6",
    stripes: "#707378",
    tailTip: "#707378",
    marking: "silver-tabby",
    doodleProp: "none",
  },
  // Row 3 Col 2: Milk-Tea Solid Loaf
  CREAM_LOAF_CAT: {
    base: "#E3C7B8",
    tailTip: "#CCA997",
    marking: "milktea-solid",
    doodleProp: "sprout",
  },
  // Row 2 Col 3: Siamese Oval Mask Loaf
  SIAMESE_CAT: {
    base: "#FCF8EC",
    patch1: "#BEB3A8",
    tailTip: "#9E9388",
    marking: "siamese-mask",
    doodleProp: "none",
  },
  // Row 6 Col 2: Dusty Russian Blue Tabby Loaf
  RUSSIAN_BLUE_TS: {
    base: "#8692AA",
    stripes: "#5B667D",
    tailTip: "#5B667D",
    marking: "Russian-tabby",
    doodleProp: "cap",
  },
  // Row 4 Col 2: Matte Black Cat with Golden Slit Eyes
  BLACK_WITCH_CAT: {
    base: "#3F3E42",
    tailTip: "#323135",
    eyeColor: "#FAD25A",
    eyeStroke: true,
    marking: "black-gold",
    doodleProp: "witch-hat",
  },
  // Row 6 Col 4: Soft Peach-Apricot with Fluffy White Bib
  SAKURA_MUNCHKIN: {
    base: "#FDBB84",
    patch1: "#FFFDF9",
    earInner: "#F79BB0",
    marking: "peach-bib",
    doodleProp: "flower",
  },
  // Row 1 Col 4: Ragdoll / Taupe Bicolor Loaf
  SCOTTISH_PYTHON: {
    base: "#FFFFFF",
    patch1: "#C9B3A3",
    tailTip: "#C9B3A3",
    marking: "ragdoll-bicolor",
    doodleProp: "scarf",
  },
  // Row 5 Col 1: Warm Taupe-Brown Tabby Loaf
  BENGAL_RUST: {
    base: "#C0B7A9",
    stripes: "#7E7364",
    tailTip: "#7E7364",
    marking: "ginger-tabby",
    doodleProp: "sprout",
  },
  // Row 1 Col 1: Pure White Mochi Loaf
  ODD_EYE_WHITE: {
    base: "#FFFFFF",
    earInner: "#FADADD",
    marking: "pure-white",
    doodleProp: "star",
  },
  // Row 2 Col 2: Cow Patch Loaf in Bubble Helmet
  NEBULA_SPACE_CAT: {
    base: "#FFFFFF",
    patch1: "#4F4E54",
    tailTip: "#4F4E54",
    marking: "cow-patch",
    doodleProp: "helmet",
  },
  // Row 5 Col 2: Butter-Cream Bib Loaf with Tiny Doodle Crown
  ROYAL_PERSIAN_KING: {
    base: "#F7DFB6",
    patch1: "#FFFFFF",
    marking: "butter-bib",
    doodleProp: "crown",
  },
  // Pastel Calico Star Loaf
  NYAN_PRISM_CAT: {
    base: "#FFFFFF",
    patch1: "#FFB5D0",
    patch2: "#A5E8FF",
    tailTip: "#FFE07D",
    marking: "prism-calico",
    doodleProp: "star",
  },
  // Row 4 Col 4: Cool Grey Eye-Patch Loaf
  STARLIGHT_SPHYNX: {
    base: "#FFFFFF",
    patch1: "#B0B4B9",
    marking: "grey-eye-patch",
    doodleProp: "star",
  },
  // Evo 1: Fluffy Mane Ginger King Loaf
  CELESTIAL_LION_CAT: {
    base: "#FDC47E",
    patch1: "#FFF8EC",
    stripes: "#E09242",
    marking: "peach-bib",
    doodleProp: "mane",
  },
  // Evo 2: Charcoal Speckled Loaf with Mint Eyes (Row 2 Col 1)
  CYBER_NEON_CAT: {
    base: "#65676B",
    eyeColor: "#7CFFB2",
    eyeStroke: true,
    tailTip: "#4B4D50",
    marking: "charcoal-fleck",
    doodleProp: "antenna",
  },
  // Wave 2 #19: Chocolate Brownie Loaf
  CHOCO_BROWNIE_CAT: {
    base: "#9B6244",
    patch1: "#5B3222",
    earInner: "#F5B8C4",
    tailTip: "#5B3222",
    marking: "siamese-mask",
    doodleProp: "none",
  },
  // Wave 2 #20: Pastel Matcha Cream Loaf
  MATCHA_CREAM_CAT: {
    base: "#BAE8B8",
    patch1: "#FFFDF6",
    tailTip: "#78BF7B",
    marking: "butter-bib",
    doodleProp: "sprout",
  },
  // Wave 2 #21: Oreo Cow-Patch Loaf
  COW_OREO_CAT: {
    base: "#FFFFFF",
    patch1: "#2E2D33",
    tailTip: "#2E2D33",
    earInner: "#FFB5C5",
    marking: "cow-patch",
    doodleProp: "none",
  },
  // Wave 2 #22: Strawberry Milk Loaf with Beret
  STRAWBERRY_MILK_CAT: {
    base: "#FFC7DC",
    patch1: "#FFF9FB",
    earInner: "#FF78A8",
    tailTip: "#FF82AE",
    marking: "peach-bib",
    doodleProp: "beret",
  },
  // Wave 2 #23: Docker Sailor Whale-Blue Loaf with Scarf
  DOCKER_WHALE_CAT: {
    base: "#8AD0FF",
    patch1: "#FFFFFF",
    tailTip: "#4D9BE6",
    marking: "tuxedo-blaze",
    doodleProp: "scarf",
  },
  // Wave 2 #24: Caramel Espresso Barista Tabby Loaf
  COFFEE_ESPRESSO_CAT: {
    base: "#C88E5E",
    stripes: "#6E3F24",
    tailTip: "#6E3F24",
    marking: "ginger-tabby",
    doodleProp: "cap",
  },
  // Wave 2 #25: Moonlight Silver Pointed Loaf
  MOON_RABBIT_CAT: {
    base: "#ECE7FA",
    patch1: "#C0B2E8",
    eyeColor: "#FFD64D",
    eyeStroke: true,
    tailTip: "#C0B2E8",
    marking: "ragdoll-bicolor",
    doodleProp: "star",
  },
  // Wave 2 #26: Seraph Angel Cloud Loaf with Halo
  AURORA_ANGEL_CAT: {
    base: "#FFFFFF",
    patch1: "#FFE8F0",
    earInner: "#FFB8CE",
    eyeColor: "#5AA3FA",
    eyeStroke: true,
    marking: "pure-white",
    doodleProp: "halo",
  },
  // Wave 2 #27: Evo 3 - Sakura Blossom Empress Loaf
  SAKURA_EMPRESS_CAT: {
    base: "#FFBDD7",
    patch1: "#FFF9FC",
    earInner: "#FF649B",
    tailTip: "#FF78A8",
    marking: "peach-bib",
    doodleProp: "sakura-crown",
  },
  // Admin-Exclusive: Pearlescent Northern-Lights Aurora Loaf Cat
  AURORA_ADMIN_CAT: {
    base: "#E9FFFA",
    patch1: "#6DF2D6",
    patch2: "#9B7CFF",
    earInner: "#C2B5FF",
    eyeColor: "#5CFFE3",
    eyeStroke: true,
    tailTip: "#8E7BFF",
    marking: "aurora-veil",
    doodleProp: "aurora-crown",
  },
  // Easter Egg: Stretched Long Calico Baguette Loaf Cat
  LONG_CALICO_CAT: {
    base: "#FFFFFF",
    patch1: "#4E4D52",
    patch2: "#FAC07A",
    tailTip: "#4E4D52",
    marking: "long-calico",
    doodleProp: "none",
  },
};

const INK = "#2B2523";

/**
 * Hand-drawn minimalist Mochi Loaf Cat (`| . |` vertical pill eyes + dot nose + thick rounded ink outline)
 * rendered inside a `0 0 100 84` coordinate space!
 * Note: `renderStandaloneCatSvg` and `CatAvatar` use `viewBox="0 0 100 84"`.
 */
export function renderCatSpriteInnerMarkup(
  speciesOrType: CatSpecies | string,
  options: { animated?: boolean; uid?: string } = {}
): string {
  const species =
    typeof speciesOrType === "string"
      ? CAT_BY_TYPE[speciesOrType] ?? CAT_CATALOG[0]
      : speciesOrType;

  const spec = LOAF_SPECS[species.type] ?? LOAF_SPECS.CHEESE_CAT;
  const anim = options.animated !== false;
  const uid = (options.uid ?? species.type.toLowerCase()).replace(
    /[^a-zA-Z0-9_-]/g,
    ""
  );

  const isLong = spec.marking === "long-calico";

  // Signature organic 3/4 sitting Mochi Loaf silhouette path (or 2x stretched LongCat baguette!)
  const bodyPath = isLong
    ? "M 20 73.5 " +
      "C 13.5 73.5, 12.2 67.8, 15.2 62.5 " +
      "C 9.8 58.2, 10.2 46.8, 14.8 40.8 " +
      "C 15.2 33.2, 16.4 22.8, 20.8 19.8 " +
      "C 24.2 19.8, 27.6 26.0, 29.8 30.2 " +
      "C 33.6 29.5, 38.2 29.5, 42.0 30.2 " +
      "C 44.2 26.0, 47.6 19.8, 51.0 19.8 " +
      "C 55.4 22.8, 56.6 32.8, 57.0 40.2 " +
      "C 61.5 40.8, 67.0 41.2, 74.0 41.2 " +
      "L 138.0 41.2 " +
      "C 148.5 41.2, 154.5 50.0, 154.8 63.5 " +
      "C 155.0 71.2, 151.0 73.8, 143.5 73.8 Z"
    : "M 23 73 " +
      "C 16.5 73, 15.2 67.2, 18.2 62.2 " +
      "C 12.8 58.2, 12.8 46.5, 17.6 40.5 " +
      "C 18.0 32.5, 19.2 21.5, 23.8 18.2 " +
      "C 27.2 18.2, 30.8 24.8, 33.2 29.2 " +
      "C 37.2 28.5, 41.8 28.5, 45.8 29.2 " +
      "C 48.2 24.8, 51.8 18.2, 55.2 18.2 " +
      "C 59.8 21.5, 61.2 32.2, 61.6 40.2 " +
      "C 71.8 42.8, 78.2 52.2, 78.6 64.5 " +
      "C 79.0 71.8, 74.8 73.8, 67.5 73.8 " +
      "C 52.0 74.2, 35.0 74.0, 23 73 Z";

  const tailPath = isLong
    ? "M 152.5 64.5 C 159.5 64.0, 165.0 65.2, 165.0 69.2 C 165.0 73.0, 159.5 73.6, 151.5 73.2 Z"
    : "M 75 63.5 C 84.5 63.0, 92.5 63.2, 93.2 68.5 C 93.8 73.6, 85.8 74.0, 73.5 73.5 Z";

  // Coat markings clipped cleanly inside the loaf body
  let bodyMarkings = "";
  let tailMarkings = "";

  if (spec.tailTip) {
    tailMarkings = `<rect x="85" y="61" width="10" height="15" fill="${spec.tailTip}" />`;
  }

  switch (spec.marking) {
    case "calico":
      bodyMarkings = `
        <circle cx="23" cy="27" r="11.5" fill="${spec.patch1}" />
        <circle cx="53" cy="28" r="11" fill="${spec.patch2}" />
        <circle cx="71" cy="64" r="10.5" fill="${spec.patch2}" />
      `;
      tailMarkings = `
        <rect x="80" y="61" width="6" height="15" fill="${spec.patch2}" />
        <rect x="86" y="61" width="9" height="15" fill="${spec.patch1}" />
      `;
      break;

    case "prism-calico":
      bodyMarkings = `
        <circle cx="23" cy="27" r="11.5" fill="${spec.patch1}" />
        <circle cx="54" cy="28" r="11" fill="${spec.patch2}" />
        <circle cx="70" cy="63" r="11" fill="#FFE680" />
      `;
      break;

    case "ginger-tabby":
    case "silver-tabby":
    case "Russian-tabby": {
      const st = spec.stripes ?? "#888888";
      bodyMarkings = `
        <!-- Forehead stripes -->
        <rect x="35.5" y="28" width="2.8" height="7.5" rx="1.4" fill="${st}" />
        <rect x="40.5" y="28" width="2.8" height="6.5" rx="1.4" fill="${st}" />
        <!-- Right cheek stripes -->
        <rect x="52" y="45" width="9" height="3.0" rx="1.5" transform="rotate(-12 52 45)" fill="${st}" />
        <rect x="53" y="51" width="9" height="3.0" rx="1.5" transform="rotate(-8 53 51)" fill="${st}" />
        <!-- Back loaf stripes -->
        <rect x="65" y="46" width="12" height="3.6" rx="1.8" transform="rotate(-24 65 46)" fill="${st}" />
        <rect x="69" y="54" width="12" height="3.6" rx="1.8" transform="rotate(-18 69 54)" fill="${st}" />
      `;
      tailMarkings = `
        <rect x="80" y="61" width="3.5" height="15" fill="${st}" />
        <rect x="87" y="61" width="3.5" height="15" fill="${st}" />
      `;
      break;
    }

    case "ragdoll-bicolor":
      bodyMarkings = `
        <path d="M 12 15 L 36 15 L 34 40 L 12 43 Z" fill="${spec.patch1}" />
        <path d="M 43 15 L 66 15 L 66 43 L 45 40 Z" fill="${spec.patch1}" />
        <circle cx="72" cy="64" r="9" fill="${spec.patch1}" />
      `;
      break;

    case "cow-patch":
      bodyMarkings = `
        <circle cx="24" cy="30" r="12.5" fill="${spec.patch1}" />
        <circle cx="21" cy="69" r="9" fill="${spec.patch1}" />
        <circle cx="70" cy="58" r="11" fill="${spec.patch1}" />
      `;
      break;

    case "siamese-mask":
      bodyMarkings = `
        <circle cx="23" cy="22" r="7.5" fill="${spec.patch1}" />
        <circle cx="55" cy="22" r="7.5" fill="${spec.patch1}" />
        <ellipse cx="36.5" cy="48.5" rx="11.5" ry="7.8" fill="${spec.patch1}" />
      `;
      break;

    case "tuxedo-blaze":
      bodyMarkings = `
        <path d="M 36.5 43 L 47 76 L 24 76 Z" fill="${spec.patch1}" />
      `;
      break;

    case "peach-bib":
    case "butter-bib":
      bodyMarkings = `
        <path d="M 36.5 46 C 45 52, 50 64, 49 76 L 21 76 C 21 63, 28 52, 36.5 46 Z" fill="${spec.patch1}" />
      `;
      break;

    case "grey-eye-patch":
      bodyMarkings = `
        <circle cx="23" cy="24" r="9" fill="${spec.patch1}" />
        <ellipse cx="43.5" cy="48" rx="4.2" ry="5.2" fill="${spec.patch1}" />
        <circle cx="68" cy="62" r="13" fill="${spec.patch1}" />
      `;
      break;

    case "charcoal-fleck":
      bodyMarkings = `
        <circle cx="25" cy="36" r="1.1" fill="#FFFFFF" opacity="0.65" />
        <circle cx="52" cy="38" r="0.9" fill="#FFFFFF" opacity="0.65" />
        <circle cx="64" cy="56" r="1.2" fill="#FFFFFF" opacity="0.65" />
        <circle cx="48" cy="64" r="1.0" fill="#FFFFFF" opacity="0.65" />
      `;
      break;

    case "aurora-veil":
      bodyMarkings = `
        <rect x="10" y="14" width="76" height="66" fill="url(#auroraCoat-${uid})" />
        <path d="M 14 34 Q 36 22, 54 36 T 82 48 L 82 64 Q 56 54, 38 66 T 12 58 Z" fill="url(#auroraRibbon-${uid})" opacity="0.72" />
        <path d="M 18 22 Q 39 14, 62 28 L 78 44 Q 58 34, 42 42 Q 26 48, 15 36 Z" fill="#63FFD6" opacity="0.34" />
        <ellipse cx="36.5" cy="65" rx="16" ry="12" fill="#FFFFFF" opacity="0.72" />
        <circle cx="23" cy="32" r="1.3" fill="#FFFFFF" opacity="0.92" />
        <circle cx="52" cy="34" r="1.1" fill="#FFFFFF" opacity="0.9" />
        <circle cx="65" cy="52" r="1.4" fill="#E8FF75" opacity="0.9" />
        <circle cx="56" cy="62" r="1.0" fill="#FFFFFF" opacity="0.88" />
      `;
      tailMarkings = `
        <rect x="72" y="61" width="24" height="15" fill="url(#auroraCoat-${uid})" />
        <rect x="85" y="61" width="10" height="15" fill="#8C74FF" opacity="0.78" />
      `;
      break;

    case "long-calico":
      bodyMarkings = `
        <circle cx="20" cy="28" r="11.2" fill="${spec.patch1}" />
        <circle cx="50" cy="28" r="10.8" fill="${spec.patch2}" />
        <ellipse cx="83" cy="42.5" rx="17.5" ry="10.2" fill="${spec.patch1}" />
        <ellipse cx="126" cy="42.5" rx="18.5" ry="10.8" fill="${spec.patch2}" />
      `;
      tailMarkings = `
        <rect x="155.8" y="62" width="2.8" height="13" fill="${spec.patch2}" />
        <rect x="158.6" y="62" width="2.8" height="13" fill="${spec.patch1}" />
        <rect x="161.4" y="62" width="3.8" height="13" fill="${spec.patch2}" />
      `;
      break;
  }

  const earInnerMarkup = spec.earInner
    ? `
      <path d="M 21.5 27 C 22 22.5, 23.5 21, 25 21 C 26.5 21, 28.5 24, 29.5 27.5 Z" fill="${spec.earInner}" />
      <path d="M 50.5 27.5 C 51.5 24, 53.5 21, 55 21 C 56.5 21, 58 22.5, 58.5 27 Z" fill="${spec.earInner}" />
    `
    : "";

  // Minimal hand-drawn doodle accessories in the exact same `#2B2523` rounded pen line!
  let propBack = "";
  let propFront = "";
  switch (spec.doodleProp) {
    case "sprout":
      propFront = `
        <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M 39 28 Q 39 20 41 17" fill="none" />
          <ellipse cx="36" cy="17" rx="4.5" ry="2.6" transform="rotate(-22 36 17)" fill="#A8E66B" />
          <ellipse cx="44.5" cy="17.5" rx="4.2" ry="2.4" transform="rotate(24 44.5 17.5)" fill="#A8E66B" />
        </g>
      `;
      break;
    case "flower":
      propFront = `
        <g transform="translate(55, 24)" stroke="${INK}" stroke-width="1.8">
          <circle cx="0" cy="-3.6" r="3.0" fill="#FFB3C6" />
          <circle cx="3.5" cy="-1.0" r="3.0" fill="#FFB3C6" />
          <circle cx="2.2" cy="3.0" r="3.0" fill="#FFB3C6" />
          <circle cx="-2.2" cy="3.0" r="3.0" fill="#FFB3C6" />
          <circle cx="-3.5" cy="-1.0" r="3.0" fill="#FFB3C6" />
          <circle cx="0" cy="0" r="2.1" fill="#FFE57F" />
        </g>
      `;
      break;
    case "crown":
      propFront = `
        <path d="M 31 28 L 32.5 17.5 L 36.8 22.5 L 40 16.5 L 43.2 22.5 L 47.5 17.5 L 49 28 Z" fill="#FFE066" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" />
      `;
      break;
    case "witch-hat":
      propFront = `
        <g stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="39.5" cy="26.5" rx="14" ry="3.4" fill="#7E62C9" />
          <path d="M 30.5 26 L 39.5 9.5 L 48.5 26 Z" fill="#7E62C9" />
          <path d="M 32.2 23.5 Q 39.5 25 46.8 23.5" stroke="#FFE066" stroke-width="2.4" fill="none" />
        </g>
      `;
      break;
    case "scarf":
      propFront = `
        <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M 20 58 Q 38 63 57 57" stroke="#5C9CE6" stroke-width="5.5" fill="none" />
          <path d="M 20 58 Q 38 63 57 57" stroke="${INK}" stroke-width="2.1" fill="none" />
          <rect x="44" y="57" width="6.5" height="11" rx="3" fill="#FFE066" />
        </g>
      `;
      break;
    case "cap":
      propFront = `
        <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <path d="M 29 28.5 C 31 20, 47 20, 49 28.5 Z" fill="#6BB5FF" />
          <path d="M 24 28.5 L 35 28.5" stroke-width="2.6" />
        </g>
      `;
      break;
    case "helmet":
      propFront = `
        <circle cx="38.5" cy="43" r="29" fill="#B8ECFF" fill-opacity="0.16" stroke="${INK}" stroke-width="2.1" />
        <path d="M 21 26 Q 27 19 36 18" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.85" />
      `;
      break;
    case "star":
      propFront = `
        <path d="M 39.5 12.5 L 41.2 16.8 L 45.8 17.2 L 42.2 20.1 L 43.3 24.5 L 39.5 22.1 L 35.7 24.5 L 36.8 20.1 L 33.2 17.2 L 37.8 16.8 Z" fill="#FFE675" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round" />
      `;
      break;
    case "mane":
      propBack = `
        <circle cx="39" cy="45" r="27" fill="#FFB265" stroke="${INK}" stroke-width="2.4" stroke-dasharray="9 4" />
      `;
      propFront = `
        <path d="M 32 27.5 L 34 18.5 L 38 23 L 41 17.5 L 44 23 L 47 18.5 L 48.5 27.5 Z" fill="#FFE066" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round" />
      `;
      break;
    case "antenna":
      propFront = `
        <g stroke="${INK}" stroke-width="2.2" stroke-linecap="round">
          <line x1="39.5" y1="28" x2="39.5" y2="16" />
          <circle cx="39.5" cy="13.5" r="3.4" fill="#7CFFB2" />
        </g>
      `;
      break;
    case "beret":
      propFront = `
        <g stroke="${INK}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="41" cy="25" rx="13" ry="5.5" transform="rotate(-12 41 25)" fill="#FF6E9A" />
          <path d="M 40 19 L 41 16" />
        </g>
      `;
      break;
    case "halo":
      propFront = `
        <ellipse cx="39" cy="14" rx="12" ry="3.8" fill="none" stroke="#FFE066" stroke-width="3.6" />
        <ellipse cx="39" cy="14" rx="12" ry="3.8" fill="none" stroke="${INK}" stroke-width="1.5" />
      `;
      break;
    case "sakura-crown":
      propFront = `
        <g stroke="${INK}" stroke-width="2.0" stroke-linejoin="round">
          <path d="M 31 28 L 32.5 17.5 L 36.8 22.5 L 40 16.5 L 43.2 22.5 L 47.5 17.5 L 49 28 Z" fill="#FFE066" />
          <circle cx="40" cy="24" r="2.3" fill="#FF6E9A" />
          <circle cx="55.5" cy="24" r="2.7" fill="#FFB3C6" />
          <circle cx="58.5" cy="26.5" r="2.7" fill="#FFB3C6" />
        </g>
      `;
      break;
    case "aurora-crown":
      propBack = `
        <path d="M 10 44 Q 20 12, 46 14 Q 70 16, 84 48" fill="none" stroke="url(#auroraRibbon-${uid})" stroke-width="5.5" stroke-linecap="round" opacity="0.58" />
      `;
      propFront = `
        <g>
          <ellipse cx="39.5" cy="14.5" rx="13" ry="3.8" fill="none" stroke="url(#auroraRibbon-${uid})" stroke-width="3.6" />
          <ellipse cx="39.5" cy="14.5" rx="13" ry="3.8" fill="none" stroke="${INK}" stroke-width="1.4" />
          <path d="M 39.5 6.5 L 40.9 10.2 L 44.6 11.4 L 40.9 12.6 L 39.5 16.2 L 38.1 12.6 L 34.4 11.4 L 38.1 10.2 Z" fill="#7EFFEA" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" />
          <circle cx="17" cy="23" r="1.6" fill="#7EFFEA" />
          <circle cx="66" cy="24" r="1.7" fill="#D5AEFF" />
        </g>
      `;
      break;
  }

  // Eyes: Either minimalist solid ink vertical pills OR golden/mint slit eyes on dark coats (Row 4 Col 2!)
  const eyeFill = spec.eyeColor ?? INK;
  const eyeExtra = spec.eyeStroke
    ? `stroke="${INK}" stroke-width="1.1"`
    : "";

  const leftEyeX =
    species.type === "ODD_EYE_WHITE" ? "#56C5FF" : eyeFill;
  const rightEyeX =
    species.type === "ODD_EYE_WHITE" ? "#F7C948" : eyeFill;
  const oddStroke =
    species.type === "ODD_EYE_WHITE"
      ? `stroke="${INK}" stroke-width="1.1"`
      : eyeExtra;

  const bodyCls = anim ? `class="mochi-body-${uid}"` : "";
  const tailCls = anim ? `class="mochi-tail-${uid}"` : "";
  const blinkCls = anim ? `class="mochi-blink-${uid}"` : "";

  const shadowCx = isLong ? 85 : 48;
  const shadowRx = isLong ? 75 : 31;
  const bodyOrigin = isLong ? "85px 74px" : "48px 74px";
  const tailOrigin = isLong ? "154px 69px" : "75px 69px";
  const blinkOrigin = isLong ? "32px 49px" : "36px 48px";
  const cheekContour = isLong
    ? "M 57.2 40.2 C 58.8 47.5, 57.8 54.5, 54.4 59.8"
    : "M 61.5 40.2 C 63.2 47.5, 62.2 54.5, 58.8 59.8";
  const faceMarkup = isLong
    ? `
      <g ${blinkCls}>
        <rect x="24.5" y="44.8" width="3.1" height="7.6" rx="1.55" fill="${leftEyeX}" ${oddStroke} />
        <rect x="38.2" y="44.8" width="3.1" height="7.6" rx="1.55" fill="${rightEyeX}" ${oddStroke} />
      </g>
      <ellipse cx="31.4" cy="50.7" rx="1.6" ry="1.3" fill="${INK}" />`
    : `
      <g ${blinkCls}>
        <rect x="28.2" y="44.2" width="3.2" height="7.8" rx="1.6" fill="${leftEyeX}" ${oddStroke} />
        <rect x="42.2" y="44.2" width="3.2" height="7.8" rx="1.6" fill="${rightEyeX}" ${oddStroke} />
      </g>
      <ellipse cx="35.4" cy="50.2" rx="1.65" ry="1.35" fill="${INK}" />`;

  const animStyles = anim
    ? `
    <style>
      @keyframes mochi-squish-${uid} {
        0%, 100% { transform: translateY(0px) scale(1, 1); transform-origin: ${bodyOrigin}; }
        50% { transform: translateY(0.8px) scale(1.025, 0.975); transform-origin: ${bodyOrigin}; }
      }
      @keyframes mochi-tail-${uid} {
        0%, 100% { transform: rotate(0deg); transform-origin: ${tailOrigin}; }
        50% { transform: rotate(-7deg); transform-origin: ${tailOrigin}; }
      }
      @keyframes mochi-blink-${uid} {
        0%, 92%, 100% { transform: scaleY(1); transform-origin: ${blinkOrigin}; }
        95% { transform: scaleY(0.12); transform-origin: ${blinkOrigin}; }
      }
      .mochi-body-${uid} { animation: mochi-squish-${uid} 2.2s ease-in-out infinite; }
      .mochi-tail-${uid} { animation: mochi-tail-${uid} 1.8s ease-in-out infinite; }
      .mochi-blink-${uid} { animation: mochi-blink-${uid} 4.2s ease-in-out infinite; }
    </style>`
    : "";

  const auroraDefs =
    spec.marking === "aurora-veil"
      ? `
      <linearGradient id="auroraCoat-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#D7FFF3" />
        <stop offset="48%" stop-color="#9CEBFF" />
        <stop offset="100%" stop-color="#C9A8FF" />
      </linearGradient>
      <linearGradient id="auroraRibbon-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#4FFFD0" />
        <stop offset="45%" stop-color="#5EDBFF" />
        <stop offset="80%" stop-color="#A67CFF" />
        <stop offset="100%" stop-color="#FF94DF" />
      </linearGradient>`
      : "";

  return `
    ${animStyles}
    <defs>
      ${auroraDefs}
      <clipPath id="bodyClip-${uid}">
        <path d="${bodyPath}" />
      </clipPath>
      <clipPath id="tailClip-${uid}">
        <path d="${tailPath}" />
      </clipPath>
    </defs>
    <ellipse cx="${shadowCx}" cy="75.5" rx="${shadowRx}" ry="3.6" fill="#E8C9B8" opacity="0.38" />
    <g ${bodyCls}>
      ${propBack}
      <!-- Loaf Tail -->
      <g ${tailCls}>
        <g clip-path="url(#tailClip-${uid})">
          <path d="${tailPath}" fill="${spec.base}" />
          ${tailMarkings}
        </g>
        <path d="${tailPath}" fill="none" stroke="${INK}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" />
      </g>

      <!-- Clipped Coat Colors & Markings -->
      <g clip-path="url(#bodyClip-${uid})">
        <path d="${bodyPath}" fill="${spec.base}" />
        ${bodyMarkings}
        ${earInnerMarkup}
      </g>

      <!-- Thick Hand-Drawn Rounded Ink Outline -->
      <path d="${bodyPath}" fill="none" stroke="${INK}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Signature 3/4 Cheek-to-Loaf Inner Contour Line -->
      <path d="${cheekContour}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" />

      <!-- Minimalist "|  .  |" Loaf Face -->
      ${faceMarkup}

      ${propFront}
    </g>
  `;
}

export function renderStandaloneCatSvg(
  speciesOrType: CatSpecies | string,
  size = 128
): string {
  const species =
    typeof speciesOrType === "string"
      ? CAT_BY_TYPE[speciesOrType] ?? CAT_CATALOG[0]
      : speciesOrType;
  const isLong = species.type === "LONG_CALICO_CAT";
  const vbWidth = isLong ? 168 : 100;
  const renderWidth = isLong ? Math.round(size * 1.68) : size;
  const renderHeight = Math.round(size * 0.84);
  const inner = renderCatSpriteInnerMarkup(species, {
    animated: true,
    uid: "solo",
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${renderWidth}" height="${renderHeight}" viewBox="0 0 ${vbWidth} 84" fill="none">${inner}</svg>`;
}

/**
 * GitHub README Line Mode dynamic SVG badge:
 * Minimalist Mochi Loaf Cat scooting back and forth!
 */
export function renderLineModeSvg(params: {
  username: string;
  cat: OwnedCatView;
  width?: number;
  height?: number;
  showLabel?: boolean;
}): string {
  const width = Math.min(1200, Math.max(240, params.width ?? 600));
  const height = Math.min(300, Math.max(82, params.height ?? 116));
  const species = CAT_BY_TYPE[params.cat.type] ?? CAT_CATALOG[0];
  const tier = computeCatTier(params.cat.dropRate, params.cat.grade);
  const scale = Math.max(0.68, Math.min(1.25, (height - 28) / 84));
  const isLong = species.type === "LONG_CALICO_CAT";
  const spriteW = Math.round((isLong ? 168 : 100) * scale);
  const spriteH = Math.round(84 * scale);
  const maxTravel = Math.max(40, width - spriteW - 36);
  const yPos = Math.max(10, height - spriteH - 8);
  const duration = Math.max(8, Math.round(width / 52));

  // Notice our loaf cat naturally faces LEFT! So scaleX(-1) makes it face RIGHT on the outbound leg!
  const labelText = `${species.nameKo} · Lv.${params.cat.level}`;
  const labelWidth = Math.max(98, Math.round(labelText.length * 8.2 + 20));
  const labelOffsetX = Math.round((spriteW - labelWidth) / 2);
  const labelMarkup =
    params.showLabel !== false
      ? `
      <g transform="translate(${labelOffsetX}, -14)">
        <rect x="0" y="0" width="${labelWidth}" height="18" rx="9" fill="#FFFDFB" stroke="#2B2523" stroke-width="1.8" />
        <text x="${Math.round(labelWidth / 2)}" y="12.5" text-anchor="middle" fill="#2B2523" font-family="Nunito, system-ui, sans-serif" font-size="9.5" font-weight="800">
          ${escapeXml(labelText)}
        </text>
      </g>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${escapeXml(
    params.username
  )}'s GitCat Line Cat">
  <style>
    @keyframes walk-across {
      0% { transform: translate(${18 + spriteW}px, ${yPos}px) scaleX(-1); }
      49.9% { transform: translate(${18 + maxTravel + spriteW}px, ${yPos}px) scaleX(-1); }
      50% { transform: translate(${18 + maxTravel}px, ${yPos}px) scaleX(1); }
      99.9% { transform: translate(18px, ${yPos}px) scaleX(1); }
      100% { transform: translate(${18 + spriteW}px, ${yPos}px) scaleX(-1); }
    }
    @keyframes counter-label {
      0%, 49.9% { transform: translate(${spriteW}px, 0px) scaleX(-1); }
      50%, 100% { transform: translate(0px, 0px) scaleX(1); }
    }
    .line-walker {
      animation: walk-across ${duration}s linear infinite;
    }
    .label-upright {
      animation: counter-label ${duration}s steps(1, end) infinite;
    }
  </style>
  <line x1="14" y1="${height - 10}" x2="${width - 14}" y2="${height - 10}" stroke="#EED6CF" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 8" />
  <text x="${width - 16}" y="${height - 18}" text-anchor="end" fill="#967D80" font-family="Nunito, system-ui, sans-serif" font-size="10.5" font-weight="800">
    GitCat · ${escapeXml(params.username)} [${TIER_LABELS[tier]}]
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
 * Cozy doodle playground filled with waddling Mochi Loaf Cats!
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

  const skyTop = bg.skyTop;
  const skyBottom = bg.skyBottom;
  const lawnTop = bg.groundFill;

  const catWalkers = visibleCats
    .map((cat, idx) => {
      const species = CAT_BY_TYPE[cat.type] ?? CAT_CATALOG[0];
      const isLongCat = species.type === "LONG_CALICO_CAT";
      const lane = idx % 3;
      const yBase = 166 + lane * 26;
      const spriteW = isLongCat ? 124 : 74; // scale(0.74) of 168x84 (long) or 100x84
      const startX = 48 + ((idx * 137) % (isLongCat ? 430 : 490));
      const travel = 85 + ((idx * 61) % 115);
      const endX = Math.min(width - spriteW - 28, startX + travel);
      const dur = (7.5 + (idx % 6) * 1.7).toFixed(1);
      const uid = `f${idx}`;
      const tagRightX = isLongCat ? 48 : spriteW - 6;
      const tagLeftX = isLongCat ? 0 : 8;

      return `
      <g>
        <style>
          @keyframes farm-roam-${uid} {
            0% { transform: translate(${startX + spriteW}px, ${yBase}px) scaleX(-1); }
            49.9% { transform: translate(${endX + spriteW}px, ${yBase}px) scaleX(-1); }
            50% { transform: translate(${endX}px, ${yBase}px) scaleX(1); }
            99.9% { transform: translate(${startX}px, ${yBase}px) scaleX(1); }
            100% { transform: translate(${startX + spriteW}px, ${yBase}px) scaleX(-1); }
          }
          @keyframes farm-tag-${uid} {
            0%, 49.9% { transform: translate(${tagRightX}px, -4px) scaleX(-1); }
            50%, 100% { transform: translate(${tagLeftX}px, -4px) scaleX(1); }
          }
          .roam-${uid} { animation: farm-roam-${uid} ${dur}s ease-in-out infinite; }
          .tag-${uid} { animation: farm-tag-${uid} ${dur}s steps(1, end) infinite; }
        </style>
        <g class="roam-${uid}">
          <g class="tag-${uid}">
            <rect x="0" y="0" width="48" height="15" rx="7.5" fill="#FFFDFB" stroke="#2B2523" stroke-width="1.5" />
            <text x="24" y="10.8" text-anchor="middle" fill="#2B2523" font-family="Nunito, system-ui, sans-serif" font-size="8.8" font-weight="900">
              Lv.${cat.level}
            </text>
          </g>
          <g transform="scale(0.74)">
            ${renderCatSpriteInnerMarkup(species, { animated: true, uid })}
          </g>
        </g>
      </g>`;
    })
    .join("\n");

  const headerTitle = params.guildTitle ? params.guildTitle : params.username;
  const subMetaText = `GitHub Commits: ${params.contributions.toLocaleString()} · Loaf Cats: ${visibleCats.length}/30`;
  const pillWidth = Math.max(
    268,
    Math.min(440, 88 + Math.max(headerTitle.length * 9.5, subMetaText.length * 6.4))
  );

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
    <!-- Soft Doodle Clouds -->
    <ellipse cx="140" cy="204" rx="165" ry="42" fill="#FFFFFF" opacity="0.72" />
    <ellipse cx="420" cy="212" rx="200" ry="46" fill="#FFF5EE" opacity="0.82" />
    <ellipse cx="670" cy="204" rx="150" ry="40" fill="#FFFFFF" opacity="0.72" />

    <!-- Cozy Floor -->
    <rect x="0" y="204" width="${width}" height="96" fill="${lawnTop}" fill-opacity="0.48" />
    <line x1="24" y1="204" x2="${width - 24}" y2="204" stroke="#2B2523" stroke-opacity="0.12" stroke-width="2" stroke-dasharray="8 8" />

    <!-- Doodle Header Pill -->
    <rect x="20" y="18" width="${Math.round(pillWidth)}" height="56" rx="18" fill="#FFFFFF" stroke="#2B2523" stroke-width="2" />
    <circle cx="48" cy="46" r="14" fill="#FFF1E8" stroke="#2B2523" stroke-width="1.8" />
    <ellipse cx="48" cy="48.5" rx="4.6" ry="3.6" fill="#C45259" />
    <circle cx="43.2" cy="43.2" r="1.8" fill="#C45259" />
    <circle cx="48" cy="41.8" r="1.8" fill="#C45259" />
    <circle cx="52.8" cy="43.2" r="1.8" fill="#C45259" />
    <text x="72" y="42" fill="#2D1F21" font-family="Nunito, system-ui, sans-serif" font-size="15.5" font-weight="900">
      ${escapeXml(headerTitle)}
    </text>
    <text x="72" y="59" fill="#C45259" font-family="Nunito, system-ui, sans-serif" font-size="11.5" font-weight="800">
      ${subMetaText}
    </text>

    <!-- Roaming Mochi Loaf Cats -->
    ${
      visibleCats.length > 0
        ? catWalkers
        : `<text x="${width / 2}" y="255" text-anchor="middle" fill="#2B2523" font-family="Nunito, sans-serif" font-size="14" font-weight="800">아직 구워진 식빵냥이가 없어요 — 첫 커밋 고양이를 맞이해 보세요!</text>`
    }
  </g>
  <rect x="1.2" y="1.2" width="${width - 2.4}" height="${height - 2.4}" rx="24.8" stroke="#2B2523" stroke-opacity="0.18" stroke-width="2.4" />
</svg>`;
}
