import React, { useRef, useState } from "react";
import { Heart, PawPrint, Sparkles } from "lucide-react";
import {
  CAT_BY_TYPE,
  CAT_CATALOG,
  CatTier,
  TIER_LABELS,
  computeCatTier,
} from "../../shared/cats";
import { OwnedCatView } from "../../shared/catSvg";
import { CatAvatar } from "./CatAvatar";

export interface CollectibleCardData {
  cat: OwnedCatView;
  tier?: string;
  nameKo?: string;
  dropRate?: string;
}

interface CardColorTheme {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  ovalFill: string;
  stubTint: string;
  bodyInk: string;
  doodleColor: string;
  pillBg: string;
  pillInk: string;
}

const CARD_THEMES_BY_ACCENT: Record<string, CardColorTheme> = {
  // Unified 3-stop pastel complementary palettes matching shop ticket fan
  blushPink: {
    bgStart: "#FFB8D2",
    bgMid: "#DDD6FA",
    bgEnd: "#9EDDFF",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF3F7",
    bodyInk: "#35212B",
    doodleColor: "#C85A82",
    pillBg: "rgba(255, 255, 255, 0.9)",
    pillInk: "#6F2845",
  },
  butterYellow: {
    bgStart: "#FFE0A8",
    bgMid: "#E8CEEF",
    bgEnd: "#C8B4FF",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF8EE",
    bodyInk: "#352254",
    doodleColor: "#7E56CC",
    pillBg: "rgba(255, 255, 255, 0.9)",
    pillInk: "#4D2B8C",
  },
  freshMint: {
    bgStart: "#AAECCD",
    bgMid: "#F4ECC8",
    bgEnd: "#FFBFCF",
    ovalFill: "#FFFFFF",
    stubTint: "#F3FCF7",
    bodyInk: "#1D3629",
    doodleColor: "#2A8252",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#195333",
  },
  skyBlue: {
    bgStart: "#9BD9FF",
    bgMid: "#CFD9FB",
    bgEnd: "#FFB8D2",
    ovalFill: "#FFFFFF",
    stubTint: "#F3FAFF",
    bodyInk: "#1B2E46",
    doodleColor: "#2876AB",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#184C72",
  },
  peachApricot: {
    bgStart: "#FFBEA6",
    bgMid: "#F2D2E1",
    bgEnd: "#B2DFFA",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF6F2",
    bodyInk: "#3A232B",
    doodleColor: "#C85E45",
    pillBg: "rgba(255, 255, 255, 0.9)",
    pillInk: "#6D2E24",
  },
  // Luminous Pastel Complementary Palettes for Holo Tiers (A+ / S+ / EX / EVO)
  holoSakura: {
    bgStart: "#FFADC7",
    bgMid: "#DDD1FA",
    bgEnd: "#99DCFF",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF2F7",
    bodyInk: "#321D2D",
    doodleColor: "#C24B79",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#6D2345",
  },
  holoSapphire: {
    bgStart: "#91D3FF",
    bgMid: "#CBBFFD",
    bgEnd: "#FFAECA",
    ovalFill: "#FFFFFF",
    stubTint: "#F0F8FF",
    bodyInk: "#1A294B",
    doodleColor: "#2E6BB5",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#1A3F7A",
  },
  holoNebula: {
    bgStart: "#BDA2FF",
    bgMid: "#E4C7F0",
    bgEnd: "#FFD69C",
    ovalFill: "#FFFFFF",
    stubTint: "#F6F2FF",
    bodyInk: "#301E52",
    doodleColor: "#6E48BF",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#46258A",
  },
  holoSunsetGold: {
    bgStart: "#FFBD99",
    bgMid: "#F2CCE3",
    bgEnd: "#A3DBFF",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF5EF",
    bodyInk: "#382127",
    doodleColor: "#C2533D",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#692820",
  },
  holoAurora: {
    bgStart: "#98ECD0",
    bgMid: "#D4E8FD",
    bgEnd: "#F2B6FF",
    ovalFill: "#FFFFFF",
    stubTint: "#F0FCF8",
    bodyInk: "#1B3330",
    doodleColor: "#237F6C",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#155248",
  },
};

function pickCardTheme(catType: string, tier: CatTier): CardColorTheme {
  if (catType === "AURORA_ADMIN_CAT") return CARD_THEMES_BY_ACCENT.holoAurora;
  if (catType === "LONG_CALICO_CAT") return CARD_THEMES_BY_ACCENT.holoSunsetGold;
  if (tier === "EX" || tier === "EVOLUTION") {
    if (catType === "SAKURA_EMPRESS_CAT") return CARD_THEMES_BY_ACCENT.holoSakura;
    return catType === "CYBER_NEON_CAT" || catType === "STARLIGHT_SPHYNX"
      ? CARD_THEMES_BY_ACCENT.holoSapphire
      : CARD_THEMES_BY_ACCENT.holoSunsetGold;
  }
  if (tier === "S_PLUS") {
    if (catType === "AURORA_ANGEL_CAT") return CARD_THEMES_BY_ACCENT.holoSapphire;
    return catType === "ROYAL_PERSIAN_KING"
      ? CARD_THEMES_BY_ACCENT.holoSunsetGold
      : CARD_THEMES_BY_ACCENT.holoNebula;
  }
  if (tier === "A_PLUS") {
    switch (catType) {
      case "SAKURA_MUNCHKIN":
      case "STRAWBERRY_MILK_CAT":
        return CARD_THEMES_BY_ACCENT.holoSakura;
      case "RUSSIAN_BLUE_TS":
      case "ODD_EYE_WHITE":
      case "DOCKER_WHALE_CAT":
        return CARD_THEMES_BY_ACCENT.holoSapphire;
      case "BLACK_WITCH_CAT":
        return CARD_THEMES_BY_ACCENT.holoNebula;
      case "BENGAL_RUST":
      case "SCOTTISH_PYTHON":
      case "COFFEE_ESPRESSO_CAT":
      default:
        return CARD_THEMES_BY_ACCENT.holoSunsetGold;
    }
  }

  switch (catType) {
    case "CHEESE_CAT":
    case "CREAM_LOAF_CAT":
      return CARD_THEMES_BY_ACCENT.butterYellow;
    case "CALICO_CAT":
    case "COW_OREO_CAT":
      return CARD_THEMES_BY_ACCENT.blushPink;
    case "SIAMESE_CAT":
      return CARD_THEMES_BY_ACCENT.skyBlue;
    case "MACKEREL_CAT":
    case "MATCHA_CREAM_CAT":
      return CARD_THEMES_BY_ACCENT.freshMint;
    case "CHOCO_BROWNIE_CAT":
    case "TUXEDO_CAT":
    default:
      return CARD_THEMES_BY_ACCENT.peachApricot;
  }
}

const TIER_STUB_KO: Record<CatTier, string> = {
  B_MINUS: "데일리",
  A_PLUS: "레어홀로",
  S_PLUS: "코스모스",
  EX: "시크릿",
  EVOLUTION: "궁극진화",
};

const HOLO_STARS = [
  { top: "16%", left: "14%", size: 15, delay: "0s", dur: "2.1s" },
  { top: "24%", left: "82%", size: 20, delay: "0.35s", dur: "2.5s" },
  { top: "48%", left: "86%", size: 16, delay: "0.85s", dur: "2.0s" },
  { top: "54%", left: "11%", size: 18, delay: "1.15s", dur: "2.4s" },
  { top: "73%", left: "76%", size: 22, delay: "0.55s", dur: "2.3s" },
  { top: "78%", left: "26%", size: 14, delay: "1.45s", dur: "2.6s" },
  { top: "34%", left: "20%", size: 13, delay: "1.75s", dur: "2.1s" },
  { top: "18%", left: "54%", size: 16, delay: "0.2s", dur: "2.4s" },
];

export function isHoloTier(tier: CatTier): boolean {
  return tier !== "B_MINUS";
}

interface Props {
  item: CollectibleCardData;
  index?: number;
  size?: "sm" | "md" | "lg";
  restingTiltDeg?: number;
  restingOffsetY?: number;
  launchDelayMs?: number;
  animateIn?: boolean;
  onSelect?: () => void;
}

export function CatCollectibleCard({
  item,
  index = 0,
  size = "md",
  restingTiltDeg = 0,
  restingOffsetY = 0,
  launchDelayMs = 0,
  animateIn = false,
  onSelect,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const catalogIdx = CAT_CATALOG.findIndex((c) => c.type === item.cat.type);
  const species =
    CAT_BY_TYPE[item.cat.type] ?? CAT_CATALOG[catalogIdx >= 0 ? catalogIdx : 0];
  const tier = computeCatTier(item.dropRate ?? species.dropRate, item.cat.grade);
  const cardNumber = String((catalogIdx >= 0 ? catalogIdx : index) + 1).padStart(
    2,
    "0"
  );
  const theme = pickCardTheme(item.cat.type, tier);
  const hasHolo = isHoloTier(tier);
  const starCount =
    tier === "EX" || tier === "EVOLUTION"
      ? 8
      : tier === "S_PLUS"
      ? 6
      : tier === "A_PLUS"
      ? 4
      : 0;
  const avatarPx = size === "lg" ? 132 : size === "sm" ? 86 : 108;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
    const ry = (px - 0.5) * 24;
    const rx = (0.5 - py) * 22;
    setTilt({
      rx,
      ry,
      mx: Math.round(px * 100),
      my: Math.round(py * 100),
      active: true,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  }

  const holoClass = hasHolo ? `gc-holo-${tier}` : "gc-holo-none";

  return (
    <div
      className={`gc-ticket-slot size-${size} ${
        animateIn ? "is-launching" : ""
      }`}
      style={
        {
          "--rest-rot": `${restingTiltDeg}deg`,
          "--rest-y": `${restingOffsetY}px`,
          "--launch-delay": `${launchDelayMs}ms`,
        } as React.CSSProperties
      }
    >
      <div
        ref={cardRef}
        className={`gc-ticket-card ${holoClass} ${
          tilt.active ? "is-tilting" : ""
        }`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onSelect}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={
          onSelect
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect();
                }
              }
            : undefined
        }
        style={
          {
            "--card-bg-start": theme.bgStart,
            "--card-bg-mid": theme.bgMid,
            "--card-bg-end": theme.bgEnd,
            "--card-oval": theme.ovalFill,
            "--card-stub": theme.stubTint,
            "--card-ink": theme.bodyInk,
            "--card-doodle": theme.doodleColor,
            "--card-pill-bg": theme.pillBg,
            "--card-pill-ink": theme.pillInk,
            "--rx": `${tilt.rx.toFixed(2)}deg`,
            "--ry": `${tilt.ry.toFixed(2)}deg`,
            "--mx": `${tilt.mx}%`,
            "--my": `${tilt.my}%`,
          } as React.CSSProperties
        }
      >
        {/* Inner die-cut masked surface */}
        <div className="gc-ticket-surface">
          {/* Left Ticket Stub (~22%) — always crisp ink & unaffected by canvas holo wash */}
          <aside className="gc-ticket-stub">
            <div className="gc-stub-num">{cardNumber}</div>
            <div className="gc-stub-kanji" aria-label={TIER_STUB_KO[tier]}>
              {TIER_STUB_KO[tier]}
            </div>

            <div className="gc-stub-stamps" aria-hidden="true">
              <span className="gc-stub-stamp-pill">
                <Heart size={10} fill="currentColor" />
              </span>
              <span className="gc-stub-stamp-pill">
                <PawPrint size={10} />
              </span>
              <span className="gc-stub-stamp-pill">
                <Sparkles size={10} />
              </span>
            </div>

            <div className="gc-stub-vertical-copy">
              GITCAT · LV.{item.cat.level} · {item.dropRate ?? species.dropRate}
            </div>
          </aside>

          {/* Right Main Card Body (~78%) */}
          <div className="gc-ticket-body">
            {/* Soft oval backdrop */}
            <div className="gc-ticket-oval" aria-hidden="true" />

            {/* Pokemon-card Multi-Layer Hologram Shimmer scoped cleanly inside main foil zone */}
            {hasHolo && (
              <>
                <div className="gc-holo-foil" aria-hidden="true" />
                <div className="gc-holo-cosmos" aria-hidden="true" />
                <div className="gc-holo-sparkles" aria-hidden="true">
                  {HOLO_STARS.slice(0, starCount).map((star, idx) => (
                    <svg
                      key={idx}
                      className="gc-holo-star"
                      viewBox="0 0 24 24"
                      style={
                        {
                          top: star.top,
                          left: star.left,
                          width: star.size,
                          height: star.size,
                          animationDelay: star.delay,
                          animationDuration: star.dur,
                        } as React.CSSProperties
                      }
                    >
                      <path
                        d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z"
                        fill="#FFFFFF"
                      />
                    </svg>
                  ))}
                </div>
              </>
            )}

            {/* Top Header & Minimal Smile Doodle */}
            <div className="gc-ticket-head">
              <div className="gc-ticket-title-stack">
                <span className="gc-ticket-kicker">
                  {TIER_LABELS[tier]} EDITION
                </span>
                <strong className="gc-ticket-title">{species.nameKo}</strong>
              </div>

              <svg
                className="gc-ticket-doodle"
                viewBox="0 0 42 26"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="8" cy="11" r="3.4" fill="currentColor" />
                <circle cx="34" cy="9" r="3.4" fill="currentColor" />
                <path
                  d="M 10 17 C 16 24, 28 23, 33 14"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Centerpiece: Hand-Drawn GitCat Loaf Only */}
            <div className="gc-ticket-art">
              <CatAvatar type={item.cat.type} size={avatarPx} animated />
            </div>

            {/* Bottom Index & Micro Caption */}
            <div className="gc-ticket-foot">
              <div className="gc-ticket-foot-row">
                <span className="gc-ticket-hash">#{cardNumber}</span>
                <span
                  className={`gc-ticket-tier-tag ${hasHolo ? "is-rare" : ""}`}
                >
                  {TIER_LABELS[tier]} · {item.dropRate ?? species.dropRate}
                </span>
              </div>
              <p className="gc-ticket-caption">{species.tagline}</p>
            </div>

            {/* Subtle top surface holographic/specular prism streak */}
            <div
              className={`gc-ticket-glare ${hasHolo ? "is-holo-streak" : ""}`}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
