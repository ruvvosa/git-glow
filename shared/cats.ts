export type CatGrade = "DEFAULT" | "COLLABORATOR" | "EVOLUTION";
export type CatTier = "EX" | "S_PLUS" | "A_PLUS" | "B_MINUS" | "EVOLUTION";

export type CatPattern =
  | "solid"
  | "tabby"
  | "tuxedo"
  | "calico"
  | "pointed"
  | "spotted"
  | "prism";

export type CatAccessory =
  | "none"
  | "loaf-steam"
  | "ts-hoodie"
  | "witch-hat"
  | "sakura"
  | "python-scarf"
  | "rust-goggles"
  | "odd-sparkle"
  | "space-helmet"
  | "crown"
  | "prism-trail"
  | "star-collar"
  | "lion-mane"
  | "cyber-visor";

export interface CatSpecies {
  type: string;
  nameKo: string;
  nameEn: string;
  tagline: string;
  /** Display dropRate matching GitAnimals tier thresholds */
  dropRate: string;
  /** Actual gacha/commit weight (0 = special/evolution only) */
  gachaWeight: number;
  grade: CatGrade;
  adminOnly?: boolean;
  secretOnly?: boolean;
  evolvesTo?: string;
  baseSellPoints: number;
  accentHex: string;
  palette: {
    coat: string;
    secondary: string;
    belly: string;
    earInner: string;
    eyeLeft: string;
    eyeRight: string;
    nose: string;
  };
  pattern: CatPattern;
  accessory: CatAccessory;
}

/**
 * Exact tier calculation modeled after GitAnimals module 10654 / 80827:
 * - EVOLUTION grade -> EVOLUTION
 * - 0% -> EX
 * - <= 0.01% -> S_PLUS (S+)
 * - 0.02%..0.14% -> A_PLUS (A+)
 * - >= 0.15% -> B_MINUS (B-)
 */
export function computeCatTier(dropRate: string, grade: CatGrade): CatTier {
  if (grade === "EVOLUTION") return "EVOLUTION";
  const numeric = Number(dropRate.replace("%", "").trim());
  if (numeric <= 0) return "EX";
  if (numeric <= 0.01) return "S_PLUS";
  if (numeric <= 0.14) return "A_PLUS";
  return "B_MINUS";
}

export const TIER_LABELS: Record<CatTier, string> = {
  EVOLUTION: "EVO",
  EX: "EX",
  S_PLUS: "S+",
  A_PLUS: "A+",
  B_MINUS: "B-",
};

export const CAT_CATALOG: CatSpecies[] = [
  // B- Tier (Everyday adorable cats)
  {
    type: "CHEESE_CAT",
    nameKo: "치즈 태비냥",
    nameEn: "Cheese Tabby",
    tagline: "따끈한 햇살 아래 커밋 로그를 베개 삼아 자는 치즈냥",
    dropRate: "18%",
    gachaWeight: 180,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 180,
    accentHex: "#ff9147",
    palette: {
      coat: "#ff9f4a",
      secondary: "#e06d1b",
      belly: "#fff3df",
      earInner: "#ffb5c5",
      eyeLeft: "#2b2118",
      eyeRight: "#2b2118",
      nose: "#f2798f",
    },
    pattern: "tabby",
    accessory: "none",
  },
  {
    type: "TUXEDO_CAT",
    nameKo: "턱시도 신사냥",
    nameEn: "Tuxedo Cat",
    tagline: "프로덕션 배포 날에만 하얀 양말을 신는 정장 고양이",
    dropRate: "16%",
    gachaWeight: 160,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 190,
    accentHex: "#51b1fb",
    palette: {
      coat: "#26252b",
      secondary: "#17161b",
      belly: "#ffffff",
      earInner: "#f7a8b8",
      eyeLeft: "#ffd84d",
      eyeRight: "#ffd84d",
      nose: "#ff8da1",
    },
    pattern: "tuxedo",
    accessory: "none",
  },
  {
    type: "CALICO_CAT",
    nameKo: "삼색 행운냥",
    nameEn: "Lucky Calico",
    tagline: "세 가지 색 패치로 머지 컨플릭트를 막아주는 복덩이",
    dropRate: "15%",
    gachaWeight: 150,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 200,
    accentHex: "#f788d2",
    palette: {
      coat: "#fffaf2",
      secondary: "#ff8c42",
      belly: "#2d2a32",
      earInner: "#ffa6c1",
      eyeLeft: "#2d5a27",
      eyeRight: "#2d5a27",
      nose: "#ff859d",
    },
    pattern: "calico",
    accessory: "none",
  },
  {
    type: "MACKEREL_CAT",
    nameKo: "갈치 고등어냥",
    nameEn: "Galchi Tabby",
    tagline: "새벽 2시 디버깅 모니터 앞을 지키는 민첩한 줄무늬냥",
    dropRate: "15%",
    gachaWeight: 150,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 200,
    accentHex: "#4ad5e8",
    palette: {
      coat: "#8d96a5",
      secondary: "#49505c",
      belly: "#f2f4f8",
      earInner: "#ebb0bd",
      eyeLeft: "#58df8c",
      eyeRight: "#58df8c",
      nose: "#e07a8c",
    },
    pattern: "tabby",
    accessory: "none",
  },
  {
    type: "CREAM_LOAF_CAT",
    nameKo: "식빵 크림냥",
    nameEn: "Cream Loaf",
    tagline: "갓 구운 파치먼트 크림색 식빵 자세의 달인",
    dropRate: "13%",
    gachaWeight: 130,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 220,
    accentHex: "#ffe747",
    palette: {
      coat: "#f6dcc0",
      secondary: "#dfb58c",
      belly: "#fffaf2",
      earInner: "#f9b4c4",
      eyeLeft: "#3d2e24",
      eyeRight: "#3d2e24",
      nose: "#f48b9e",
    },
    pattern: "solid",
    accessory: "loaf-steam",
  },
  {
    type: "SIAMESE_CAT",
    nameKo: "사파이어 샴냥",
    nameEn: "Sapphire Siamese",
    tagline: "푸른 눈동자로 코드 리뷰 코멘트를 꿰뚫어 보는 샴",
    dropRate: "11%",
    gachaWeight: 110,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 240,
    accentHex: "#51b1fb",
    palette: {
      coat: "#efe4d4",
      secondary: "#594338",
      belly: "#faf4eb",
      earInner: "#d49a9a",
      eyeLeft: "#3aa6ff",
      eyeRight: "#3aa6ff",
      nose: "#46332a",
    },
    pattern: "pointed",
    accessory: "none",
  },

  // A+ Tier (Rare themed & developer cats — 0.02%..0.14% display, generous gacha weight so players can pull them!)
  {
    type: "RUSSIAN_BLUE_TS",
    nameKo: "러시안블루 TS냥",
    nameEn: "TypeScript Blue",
    tagline: "any 타입을 보면 앞발로 조용히 지워버리는 엄격한 코딩냥",
    dropRate: "0.12%",
    gachaWeight: 48,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 520,
    accentHex: "#51b1fb",
    palette: {
      coat: "#6c7d96",
      secondary: "#4b5b73",
      belly: "#9aa9bf",
      earInner: "#c996ac",
      eyeLeft: "#38ef7d",
      eyeRight: "#38ef7d",
      nose: "#485466",
    },
    pattern: "solid",
    accessory: "ts-hoodie",
  },
  {
    type: "BLACK_WITCH_CAT",
    nameKo: "트와일라잇 마녀냥",
    nameEn: "Twilight Witch Cat",
    tagline: "보랏빛 밤하늘에서 별가루로 버그를 정화하는 마법 고양이",
    dropRate: "0.10%",
    gachaWeight: 42,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 580,
    accentHex: "#b26bf5",
    palette: {
      coat: "#1f1b2c",
      secondary: "#372b4d",
      belly: "#2f2842",
      earInner: "#b26bf5",
      eyeLeft: "#ffe747",
      eyeRight: "#ffe747",
      nose: "#b977f8",
    },
    pattern: "solid",
    accessory: "witch-hat",
  },
  {
    type: "SAKURA_MUNCHKIN",
    nameKo: "봄꽃 먼치킨냥",
    nameEn: "Blossom Munchkin",
    tagline: "짧은 다리로 종종걸음 치며 분홍 꽃잎을 흩날리는 봄 고양이",
    dropRate: "0.09%",
    gachaWeight: 38,
    grade: "DEFAULT",
    evolvesTo: "SAKURA_EMPRESS_CAT",
    baseSellPoints: 620,
    accentHex: "#f788d2",
    palette: {
      coat: "#ffdbe9",
      secondary: "#f79ec0",
      belly: "#fff7fb",
      earInner: "#ff6fa5",
      eyeLeft: "#8200db",
      eyeRight: "#8200db",
      nose: "#ff5c8a",
    },
    pattern: "solid",
    accessory: "sakura",
  },
  {
    type: "SCOTTISH_PYTHON",
    nameKo: "스코티시 파이썬냥",
    nameEn: "Python Fold",
    tagline: "들여쓰기 한 칸의 오차도 허용하지 않는 노란 목도리 고양이",
    dropRate: "0.08%",
    gachaWeight: 35,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 650,
    accentHex: "#ffe747",
    palette: {
      coat: "#b8b2a6",
      secondary: "#8c8578",
      belly: "#edeae4",
      earInner: "#eb9fb0",
      eyeLeft: "#ff9147",
      eyeRight: "#ff9147",
      nose: "#d67a8a",
    },
    pattern: "solid",
    accessory: "python-scarf",
  },
  {
    type: "BENGAL_RUST",
    nameKo: "뱅갈 러스트냥",
    nameEn: "Rustacean Bengal",
    tagline: "메모리 안전 고글을 쓰고 광속으로 빌드를 끝내는 야생 뱅갈",
    dropRate: "0.06%",
    gachaWeight: 30,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 700,
    accentHex: "#ff9147",
    palette: {
      coat: "#e68a3e",
      secondary: "#7a3b12",
      belly: "#ffe8c8",
      earInner: "#f29b9b",
      eyeLeft: "#4ad5e8",
      eyeRight: "#4ad5e8",
      nose: "#c9533b",
    },
    pattern: "spotted",
    accessory: "rust-goggles",
  },
  {
    type: "ODD_EYE_WHITE",
    nameKo: "오드아이 구름냥",
    nameEn: "Cloud Odd-Eye",
    tagline: "하늘빛과 금빛 눈동자에 석양 구름을 담은 신비로운 백묘",
    dropRate: "0.04%",
    gachaWeight: 26,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 780,
    accentHex: "#4ad5e8",
    palette: {
      coat: "#ffffff",
      secondary: "#e9e4f5",
      belly: "#f8f7f2",
      earInner: "#f788d2",
      eyeLeft: "#4ad5e8",
      eyeRight: "#ffe747",
      nose: "#ffa3c2",
    },
    pattern: "solid",
    accessory: "odd-sparkle",
  },

  // S+ Tier (<= 0.01% display, mythic pulls)
  {
    type: "NEBULA_SPACE_CAT",
    nameKo: "네뷸라 우주비행냥",
    nameEn: "Nebula Astro Cat",
    tagline: "유리 헬멧을 쓰고 성운 사이로 커밋 위성을 쏘아 올리는 우주냥",
    dropRate: "0.01%",
    gachaWeight: 10,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 1600,
    accentHex: "#b26bf5",
    palette: {
      coat: "#41236b",
      secondary: "#b26bf5",
      belly: "#dab2ff",
      earInner: "#f788d2",
      eyeLeft: "#4ad5e8",
      eyeRight: "#f788d2",
      nose: "#ff9147",
    },
    pattern: "spotted",
    accessory: "space-helmet",
  },
  {
    type: "ROYAL_PERSIAN_KING",
    nameKo: "로열 페르시안킹",
    nameEn: "Royal Persian King",
    tagline: "황금 왕관을 쓰고 주간 기여도 왕좌를 다스리는 제왕 고양이",
    dropRate: "0.01%",
    gachaWeight: 8,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 1800,
    accentHex: "#ffe747",
    palette: {
      coat: "#fcf8ee",
      secondary: "#e6d8bd",
      belly: "#ffffff",
      earInner: "#ffb0c8",
      eyeLeft: "#8200db",
      eyeRight: "#8200db",
      nose: "#f788d2",
    },
    pattern: "solid",
    accessory: "crown",
  },

  // EX Tier (0% special / quiz jackpot / collaborator)
  {
    type: "NYAN_PRISM_CAT",
    nameKo: "오로라 프리즘냥",
    nameEn: "Aurora Prism Cat",
    tagline: "퀴즈 만점자와 전설의 집사에게만 찾아오는 무지개 별빛 고양이",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "COLLABORATOR",
    baseSellPoints: 2600,
    accentHex: "#ee5968",
    palette: {
      coat: "#f788d2",
      secondary: "#b26bf5",
      belly: "#ffe747",
      earInner: "#4ad5e8",
      eyeLeft: "#190922",
      eyeRight: "#190922",
      nose: "#ee5968",
    },
    pattern: "prism",
    accessory: "prism-trail",
  },
  {
    type: "STARLIGHT_SPHYNX",
    nameKo: "별자리 스핑크스냥",
    nameEn: "Starlight Sphynx",
    tagline: "트와일라잇 서재의 고대 커밋 비문을 해독하는 수호묘",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "COLLABORATOR",
    baseSellPoints: 2400,
    accentHex: "#58df8c",
    palette: {
      coat: "#f3d1dc",
      secondary: "#d19eb5",
      belly: "#fce8ef",
      earInner: "#b26bf5",
      eyeLeft: "#58df8c",
      eyeRight: "#58df8c",
      nose: "#b036a4",
    },
    pattern: "solid",
    accessory: "star-collar",
  },

  // EVOLUTION Tier (Lv.10+ evolved forms)
  {
    type: "CELESTIAL_LION_CAT",
    nameKo: "셀레스티얼 사자냥",
    nameEn: "Celestial Sun Lion",
    tagline: "Lv.10 달성과 함께 황금빛 구름 갈기가 피어난 궁극 진화 고양이",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "EVOLUTION",
    baseSellPoints: 3500,
    accentHex: "#ff9147",
    palette: {
      coat: "#ffb347",
      secondary: "#ee5968",
      belly: "#fff7dc",
      earInner: "#f788d2",
      eyeLeft: "#8200db",
      eyeRight: "#8200db",
      nose: "#ee5968",
    },
    pattern: "tabby",
    accessory: "lion-mane",
  },
  {
    type: "CYBER_NEON_CAT",
    nameKo: "사이버 네온냥",
    nameEn: "Cyber Neon Lynx",
    tagline: "홀로그램 바이저로 전 세계 오픈소스 트리를 스캔하는 진화 코딩냥",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "EVOLUTION",
    baseSellPoints: 3500,
    accentHex: "#4ad5e8",
    palette: {
      coat: "#231938",
      secondary: "#4ad5e8",
      belly: "#b26bf5",
      earInner: "#58df8c",
      eyeLeft: "#58df8c",
      eyeRight: "#58df8c",
      nose: "#4ad5e8",
    },
    pattern: "tabby",
    accessory: "cyber-visor",
  },

  // === Wave 2: 9 New Hand-Drawn Mochi Loaf Cats (#19 ~ #27) ===
  // B- Tier (3 New Everyday Dessert & Cafe Coats)
  {
    type: "CHOCO_BROWNIE_CAT",
    nameKo: "초코 브라우니냥",
    nameEn: "Choco Brownie",
    tagline: "코코아 파우더와 바삭한 쿠키 귀를 얹고 갓 구워진 달콤한 브라우니 식빵",
    dropRate: "14%",
    gachaWeight: 140,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 210,
    accentHex: "#a06242",
    palette: {
      coat: "#9b5d3f",
      secondary: "#5b3120",
      belly: "#fff3e4",
      earInner: "#f2a9b5",
      eyeLeft: "#2b2118",
      eyeRight: "#2b2118",
      nose: "#f07c92",
    },
    pattern: "pointed",
    accessory: "none",
  },
  {
    type: "MATCHA_CREAM_CAT",
    nameKo: "말차 라떼냥",
    nameEn: "Matcha Latte Loaf",
    tagline: "향긋한 녹차 크림 위에 작은 찻잎 새싹을 틔운 힐링 말차냥",
    dropRate: "12%",
    gachaWeight: 120,
    grade: "DEFAULT",
    evolvesTo: "SAKURA_EMPRESS_CAT",
    baseSellPoints: 230,
    accentHex: "#6ec47f",
    palette: {
      coat: "#a8dfa9",
      secondary: "#61ab70",
      belly: "#f7fff4",
      earInner: "#ffbfd1",
      eyeLeft: "#2b2118",
      eyeRight: "#2b2118",
      nose: "#f2798f",
    },
    pattern: "solid",
    accessory: "loaf-steam",
  },
  {
    type: "COW_OREO_CAT",
    nameKo: "오레오 얼룩냥",
    nameEn: "Oreo Cow Loaf",
    tagline: "우유처럼 뽀얀 바탕에 큼직한 쿠키 얼룩무늬를 얹은 장난꾸러기 젖소냥",
    dropRate: "13%",
    gachaWeight: 130,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 215,
    accentHex: "#494950",
    palette: {
      coat: "#ffffff",
      secondary: "#333339",
      belly: "#ffffff",
      earInner: "#ffb4c4",
      eyeLeft: "#2b2118",
      eyeRight: "#2b2118",
      nose: "#ff88a0",
    },
    pattern: "spotted",
    accessory: "none",
  },

  // A+ Tier (3 New Rare Holo Themed Cats)
  {
    type: "STRAWBERRY_MILK_CAT",
    nameKo: "딸기 우유냥",
    nameEn: "Berry Cream Puff",
    tagline: "핑크 베레모를 비스듬히 쓰고 달콤한 딸기 우유 향기를 풍기는 패셔니스타",
    dropRate: "0.08%",
    gachaWeight: 36,
    grade: "DEFAULT",
    evolvesTo: "SAKURA_EMPRESS_CAT",
    baseSellPoints: 640,
    accentHex: "#ff729f",
    palette: {
      coat: "#ffc2d8",
      secondary: "#ff75a6",
      belly: "#fff8fb",
      earInner: "#ff548e",
      eyeLeft: "#592338",
      eyeRight: "#592338",
      nose: "#ff477e",
    },
    pattern: "tuxedo",
    accessory: "sakura",
  },
  {
    type: "DOCKER_WHALE_CAT",
    nameKo: "고래 컨테이너냥",
    nameEn: "Docker Sailor Cat",
    tagline: "파란 컨테이너 함대를 이끌고 어떤 환경에서도 똑같이 배포되는 마린냥",
    dropRate: "0.07%",
    gachaWeight: 32,
    grade: "DEFAULT",
    evolvesTo: "CYBER_NEON_CAT",
    baseSellPoints: 680,
    accentHex: "#42a5f5",
    palette: {
      coat: "#7bc8ff",
      secondary: "#2f7fd1",
      belly: "#f4fbff",
      earInner: "#ffb3c6",
      eyeLeft: "#1d3557",
      eyeRight: "#1d3557",
      nose: "#4299e1",
    },
    pattern: "tuxedo",
    accessory: "python-scarf",
  },
  {
    type: "COFFEE_ESPRESSO_CAT",
    nameKo: "카라멜 마키아또냥",
    nameEn: "Espresso Barista",
    tagline: "에스프레소 투샷과 고소한 스팀 밀크 거품으로 야근 개발자를 깨우는 바리스타냥",
    dropRate: "0.05%",
    gachaWeight: 28,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 740,
    accentHex: "#c97a40",
    palette: {
      coat: "#c98b5b",
      secondary: "#6b3e23",
      belly: "#fff4e6",
      earInner: "#f2a7b3",
      eyeLeft: "#3d2214",
      eyeRight: "#3d2214",
      nose: "#8c4a27",
    },
    pattern: "tabby",
    accessory: "rust-goggles",
  },

  // S+ Tier (2 New Mythic Cosmos Holo Cats)
  {
    type: "MOON_RABBIT_CAT",
    nameKo: "보름달 달토끼냥",
    nameEn: "Crescent Moon Loaf",
    tagline: "자정 달빛 아래 금빛 별가루를 찧어 레전드 커밋 행운을 빌어주는 신묘",
    dropRate: "0.01%",
    gachaWeight: 10,
    grade: "DEFAULT",
    evolvesTo: "CELESTIAL_LION_CAT",
    baseSellPoints: 1700,
    accentHex: "#f5c542",
    palette: {
      coat: "#ebe6f7",
      secondary: "#c4b6e6",
      belly: "#ffffff",
      earInner: "#ffd685",
      eyeLeft: "#e6a800",
      eyeRight: "#e6a800",
      nose: "#f788d2",
    },
    pattern: "pointed",
    accessory: "star-collar",
  },
  {
    type: "AURORA_ANGEL_CAT",
    nameKo: "엔젤 구름냥",
    nameEn: "Seraph Cloud Loaf",
    tagline: "황금빛 링 헤일로를 머리 위에 띄우고 무결점 배포를 수호하는 천사 식빵냥",
    dropRate: "0.01%",
    gachaWeight: 8,
    grade: "DEFAULT",
    evolvesTo: "SAKURA_EMPRESS_CAT",
    baseSellPoints: 1900,
    accentHex: "#7ee8fa",
    palette: {
      coat: "#fffaf7",
      secondary: "#e6d8ff",
      belly: "#ffffff",
      earInner: "#ffb3cc",
      eyeLeft: "#5a9cf8",
      eyeRight: "#5a9cf8",
      nose: "#ff85a2",
    },
    pattern: "solid",
    accessory: "odd-sparkle",
  },

  // EVOLUTION Tier (New Lv.10+ Ultimate Form #3)
  {
    type: "SAKURA_EMPRESS_CAT",
    nameKo: "만개 벚꽃여왕냥",
    nameEn: "Sakura Blossom Empress",
    tagline: "Lv.10 궁극 진화로 벚꽃 화관과 보석 광채를 두른 봄의 여왕 식빵냥",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "EVOLUTION",
    baseSellPoints: 3600,
    accentHex: "#ff74a8",
    palette: {
      coat: "#ffbdd6",
      secondary: "#ff6e9f",
      belly: "#fff7fb",
      earInner: "#ff4785",
      eyeLeft: "#c45259",
      eyeRight: "#c45259",
      nose: "#ff4785",
    },
    pattern: "solid",
    accessory: "crown",
  },

  // Admin-Exclusive Special Tier (Aurora Northern-Lights Cat)
  {
    type: "AURORA_ADMIN_CAT",
    nameKo: "오로라 아스트랄냥",
    nameEn: "Aurora Astral",
    tagline: "운영자 전용 신비로운 북극광 오로라 빛을 두른 1인 전용 수호 식빵냥",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "COLLABORATOR",
    adminOnly: true,
    baseSellPoints: 9999,
    accentHex: "#55efc4",
    palette: {
      coat: "#dffcf5",
      secondary: "#7ce8ff",
      belly: "#ffffff",
      earInner: "#b8a6ff",
      eyeLeft: "#5bffe1",
      eyeRight: "#5bffe1",
      nose: "#8be9fd",
    },
    pattern: "prism",
    accessory: "odd-sparkle",
  },

  // Easter-Egg Secret Cat (Hero 5-click discovery)
  {
    type: "LONG_CALICO_CAT",
    nameKo: "길쭉 삼색 식빵냥",
    nameEn: "Long Calico Loaf",
    tagline: "메인 화면 삼색냥을 다섯 번 쓰다듬어야 나타나는 전설의 초장신 바게트 식빵냥",
    dropRate: "0%",
    gachaWeight: 0,
    grade: "COLLABORATOR",
    secretOnly: true,
    baseSellPoints: 2400,
    accentHex: "#ff9b54",
    palette: {
      coat: "#ffffff",
      secondary: "#4e4d52",
      belly: "#fac07a",
      earInner: "#ffb5c5",
      eyeLeft: "#2b2523",
      eyeRight: "#2b2523",
      nose: "#2b2523",
    },
    pattern: "calico",
    accessory: "none",
  },
];

export const CAT_BY_TYPE: Record<string, CatSpecies> = Object.fromEntries(
  CAT_CATALOG.map((cat) => [cat.type, cat])
);

export interface FarmBackground {
  id: string;
  nameKo: string;
  description: string;
  price: number;
  skyTop: string;
  skyBottom: string;
  groundFill: string;
  accentCloud: string;
  textColor: string;
}

export const FARM_BACKGROUNDS: FarmBackground[] = [
  {
    id: "TWILIGHT_CLOUD",
    nameKo: "피치 구름 캣라운지",
    description: "따스한 복숭아빛 구름과 말랑 매트가 깔린 기본 놀이터",
    price: 0,
    skyTop: "#FFF7F4",
    skyBottom: "#FFEAE3",
    groundFill: "#FCD8CB",
    accentCloud: "#FF878B",
    textColor: "#2D1F21",
  },
  {
    id: "PARCHMENT_LIBRARY",
    nameKo: "따뜻한 양피지 캣타워",
    description: "크림색 원고지와 원목 선반 위를 고양이들이 거니는 아늑한 서재",
    price: 800,
    skyTop: "#f8f7f2",
    skyBottom: "#edeae4",
    groundFill: "#d8d6ce",
    accentCloud: "#ff9147",
    textColor: "#1d1d1c",
  },
  {
    id: "SAKURA_GARDEN",
    nameKo: "봄바람 벚꽃 테라스",
    description: "분홍 꽃잎이 흩날리는 파스텔 정원",
    price: 1200,
    skyTop: "#fff0f7",
    skyBottom: "#ffd6eb",
    groundFill: "#f788d2",
    accentCloud: "#ffffff",
    textColor: "#1d1d1c",
  },
  {
    id: "MINT_MEADOW",
    nameKo: "민트 클로버 초원",
    description: "싱그러운 아침 이슬과 네잎클로버 언덕",
    price: 1100,
    skyTop: "#e6fbff",
    skyBottom: "#dcfce7",
    groundFill: "#58df8c",
    accentCloud: "#4ad5e8",
    textColor: "#1d1d1c",
  },
  {
    id: "NEON_ROOFTOP",
    nameKo: "미드나잇 네온 옥상",
    description: "새벽 코딩 감성의 청록·자주 네온사인 루프탑",
    price: 1600,
    skyTop: "#0f0c24",
    skyBottom: "#2a1650",
    groundFill: "#2c91af",
    accentCloud: "#4ad5e8",
    textColor: "#f8f7f2",
  },
];

export const BACKGROUND_BY_ID: Record<string, FarmBackground> = Object.fromEntries(
  FARM_BACKGROUNDS.map((bg) => [bg.id, bg])
);

export interface ShopItem {
  id: string;
  nameKo: string;
  description: string;
  price: number;
  badgeColor: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "CATNIP_TREAT",
    nameKo: "유기농 캣닢 츄르 (+2 Lv)",
    description: "선택한 고양이의 레벨을 즉시 +2 올려줍니다.",
    price: 350,
    badgeColor: "#FBB489",
  },
  {
    id: "ROYAL_SALMON_FEAST",
    nameKo: "특선 연어 정식 (+5 Lv)",
    description: "선택한 고양이의 레벨을 단숨에 +5 올려 진화에 가까워집니다.",
    price: 750,
    badgeColor: "#FF878B",
  },
  {
    id: "PRISM_YARN_CAPSULE",
    nameKo: "프리즘 털실 캡슐 (희귀 A+ 이상 확정)",
    description: "A+, S+, 또는 전설 EX 등급 고양이를 100% 확정 입양합니다!",
    price: 1500,
    badgeColor: "#C45259",
  },
];

export interface DevQuizQuestion {
  id: string;
  category: "FRONTEND" | "BACKEND";
  level: "EASY" | "MEDIUM" | "DIFFICULT";
  problem: string;
  expectedAnswer: "YES" | "NO";
  explanation: string;
  prize: number;
}

export const DEV_QUIZ_BANK: DevQuizQuestion[] = [
  {
    id: "q1",
    category: "FRONTEND",
    level: "EASY",
    problem: "GitHub README에 삽입된 <img> 태그 안의 외부 SVG는 보안을 위해 내부 <script> 실행이 차단되지만, CSS @keyframes와 SMIL 애니메이션은 정상 동작한다.",
    expectedAnswer: "YES",
    explanation: "맞습니다! GitHub 이미지 프록시(Camo)와 브라우저는 <img> 내부 SVG의 스크립트는 막지만 CSS/SMIL 애니메이션은 그대로 렌더링합니다.",
    prize: 300,
  },
  {
    id: "q2",
    category: "BACKEND",
    level: "MEDIUM",
    problem: "HTTP PUT 메서드는 멱등성(Idempotency)을 보장하지 않으며, 동일한 요청을 여러 번 보내면 항상 새로운 리소스 ID가 생성되어야 한다.",
    expectedAnswer: "NO",
    explanation: "PUT은 대표적인 멱등(Idempotent) 메서드입니다. 새 리소스 생성이 반복되는 비멱등 메서드는 주로 POST입니다.",
    prize: 400,
  },
  {
    id: "q3",
    category: "FRONTEND",
    level: "MEDIUM",
    problem: "React에서 key prop으로 배열의 index 대신 안정적인 고유 ID를 쓰면 항목 순서가 바뀔 때 불필요한 상태 꼬임을 방지할 수 있다.",
    expectedAnswer: "YES",
    explanation: "고유 ID를 key로 사용하면 재조정(Reconciliation) 시 컴포넌트 인스턴스와 내부 상태가 정확한 아이템과 매칭됩니다.",
    prize: 400,
  },
  {
    id: "q4",
    category: "BACKEND",
    level: "DIFFICULT",
    problem: "JWT(JSON Web Token)를 Base64URL로 인코딩하면 서명 키 없이는 페이로드(Payload) 내용을 누구도 읽을 수 없도록 암호화된다.",
    expectedAnswer: "NO",
    explanation: "기본 JWT(JWS)는 암호화가 아니라 서명(위변조 검증)만 수행하므로 페이로드는 누구나 디코딩해 볼 수 있습니다.",
    prize: 500,
  },
];

export function rollWeightedCat(
  rng: () => number = Math.random,
  rareOnly = false
): CatSpecies {
  const pool = CAT_CATALOG.filter((cat) => {
    if (cat.adminOnly || cat.secretOnly) return false;
    if (rareOnly) {
      const tier = computeCatTier(cat.dropRate, cat.grade);
      return tier === "A_PLUS" || tier === "S_PLUS" || tier === "EX";
    }
    return cat.gachaWeight > 0;
  });

  const weights = pool.map((cat) => (cat.gachaWeight > 0 ? cat.gachaWeight : 5));
  const total = weights.reduce((acc, w) => acc + w, 0);
  let cursor = rng() * total;

  for (let i = 0; i < pool.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) {
      return pool[i];
    }
  }
  return pool[pool.length - 1];
}
