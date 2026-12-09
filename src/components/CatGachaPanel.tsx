import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  PawPrint,
  Sparkles,
} from "lucide-react";
import { CAT_BY_TYPE, type GachaPackId } from "../../shared/cats";
import { OwnedCatView } from "../../shared/catSvg";
import { UserProfile, apiFetch } from "../types";
import { CatAvatar } from "./CatAvatar";
import { CatCollectibleCard, CollectibleCardData } from "./CatCollectibleCard";
import { CatGachaModal, GachaPackKind } from "./CatGachaModal";

interface Props {
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onRequireAuth: () => void;
}

interface FanPackSpec {
  id: GachaPackId;
  cardNo: string;
  stubTag: string;
  editionLabel: string;
  titleKo: string;
  badgeText: string;
  cardCountText: string;
  price: number;
  description: string;
  highlightLine: string;
  tagline: string;
  catType: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  ovalFill: string;
  stubTint: string;
  bodyInk: string;
  doodleColor: string;
  pillBg: string;
  pillInk: string;
  hasHolo: boolean;
}

const FAN_PACKS: FanPackSpec[] = [
  {
    id: "PRISM_CAPSULE",
    cardNo: "01",
    stubTag: "희귀팩",
    editionLabel: "RARE FOIL PACK",
    titleKo: "프리즘 캡슐",
    badgeText: "A+~EX 100%",
    cardCountText: "1장 · Lv.3",
    price: 1500,
    description:
      "Lv.3 상태의 A+, S+, 또는 전설 EX 홀로그램 식빵냥을 100% 확정 영입하는 보라빛 캡슐팩입니다.",
    highlightLine: "A+ / S+ / EX 확정",
    tagline: "100% 홀로그램 희귀 식빵냥 1장 확정",
    catType: "NEBULA_SPACE_CAT",
    bgStart: "#C8B4FF",
    bgMid: "#E4CDF2",
    bgEnd: "#FFE0A8",
    ovalFill: "#FFFFFF",
    stubTint: "#F7F3FF",
    bodyInk: "#352254",
    doodleColor: "#7E56CC",
    pillBg: "rgba(255, 255, 255, 0.9)",
    pillInk: "#4D2B8C",
    hasHolo: true,
  },
  {
    id: "SINGLE_1",
    cardNo: "02",
    stubTag: "데일리",
    editionLabel: "DAILY LOAF PACK",
    titleKo: "데일리 식빵팩",
    badgeText: "랜덤 1장",
    cardCountText: "1장 · 랜덤",
    price: 500,
    description:
      "부담 없이 가볍게 뜯어보는 기본 카드팩! 일상 식빵냥부터 희귀 코딩냥·우주냥까지 1마리가 합류합니다.",
    highlightLine: "전체 도감 랜덤 1장",
    tagline: "가볍게 한 장 열어보는 데일리 식빵팩",
    catType: "CHEESE_CAT",
    bgStart: "#FFBEA6",
    bgMid: "#F2D2E1",
    bgEnd: "#B2DFFA",
    ovalFill: "#FFFFFF",
    stubTint: "#FFF6F2",
    bodyInk: "#3A232B",
    doodleColor: "#C85E45",
    pillBg: "rgba(255, 255, 255, 0.9)",
    pillInk: "#6D2E24",
    hasHolo: false,
  },
  {
    id: "PACK_5",
    cardNo: "03",
    stubTag: "스페셜",
    editionLabel: "BEST 5x PACK",
    titleKo: "스페셜 5연속팩",
    badgeText: "BEST · 300P↓",
    cardCountText: "5장 · A+확정",
    price: 2200,
    description:
      "단품 5회 대비 300P 할인! 5장을 한 번에 개봉하며 A+ 이상 반짝이 홀로그램 카드 최소 1장을 보장합니다.",
    highlightLine: "5장 개봉 + A+ 최소 1장 확정",
    tagline: "5장 개봉 · A+ 이상 홀로그램 100% 보장",
    catType: "SAKURA_MUNCHKIN",
    bgStart: "#9BD9FF",
    bgMid: "#CFD9FB",
    bgEnd: "#FFB8D2",
    ovalFill: "#FFFFFF",
    stubTint: "#F3FAFF",
    bodyInk: "#1B2E46",
    doodleColor: "#2876AB",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#184C72",
    hasHolo: true,
  },
  {
    id: "DESSERT_PACK",
    cardNo: "04",
    stubTag: "디저트",
    editionLabel: "CAFE PICKUP 2x",
    titleKo: "디저트 베이커리",
    badgeText: "NEW · 2장",
    cardCountText: "2장 · 카페냥",
    price: 900,
    description:
      "말차 라떼·딸기 우유·카라멜 마키아또·브라우니 등 달콤한 디저트 테마 식빵냥 2장을 픽업 확률로 만납니다.",
    highlightLine: "디저트·카페냥 2장 (A+ 확률 UP)",
    tagline: "달콤한 카페·디저트 식빵냥 2장 픽업",
    catType: "MATCHA_CREAM_CAT",
    bgStart: "#AAECCD",
    bgMid: "#F4ECC8",
    bgEnd: "#FFBFCF",
    ovalFill: "#FFFFFF",
    stubTint: "#F3FCF7",
    bodyInk: "#1D3629",
    doodleColor: "#2A8252",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#195333",
    hasHolo: false,
  },
  {
    id: "DEV_COSMIC_PACK",
    cardNo: "05",
    stubTag: "코스믹",
    editionLabel: "DEV & ASTRO 2x",
    titleKo: "데브 & 코스믹",
    badgeText: "NEW · 희귀↑",
    cardCountText: "2장 · 우주·코딩",
    price: 1100,
    description:
      "TS·Rust·Docker 개발자 고양이와 성운·달토끼·엔젤 우주냥이 모인 프리미엄 테마! 2장을 높은 희귀 확률로 뽑습니다.",
    highlightLine: "코딩·우주냥 2장 (A+/S+ 대폭 UP)",
    tagline: "개발자냥·우주냥 2장 희귀 확률 대폭 UP",
    catType: "DOCKER_WHALE_CAT",
    bgStart: "#AAC4FF",
    bgMid: "#DDD0F8",
    bgEnd: "#FFC69E",
    ovalFill: "#FFFFFF",
    stubTint: "#F2F6FF",
    bodyInk: "#1E294D",
    doodleColor: "#3D5DC2",
    pillBg: "rgba(255, 255, 255, 0.92)",
    pillInk: "#223A7D",
    hasHolo: true,
  },
];

const PACK_COST: Record<GachaPackKind, number> = {
  PRISM_CAPSULE: 1500,
  SINGLE_1: 500,
  PACK_5: 2200,
  DESSERT_PACK: 900,
  DEV_COSMIC_PACK: 1100,
};

const SKY_STARS = Array.from({ length: 78 }, (_, idx) => {
  // Deterministic star coordinates across sky (x: 1..99%, y: 2..78%)
  const seedA = (idx * 37 + 19) % 97;
  const seedB = (idx * 53 + 11) % 79;
  const size = idx % 9 === 0 ? 3.4 : idx % 3 === 0 ? 2.2 : 1.4;
  return {
    id: idx,
    left: `${(seedA + (idx % 3) * 0.7).toFixed(1)}%`,
    top: `${(seedB * 0.92 + 2).toFixed(1)}%`,
    size,
    opacity: idx % 4 === 0 ? 0.92 : idx % 2 === 0 ? 0.68 : 0.42,
    twinkle: idx % 5 === 0,
    delay: `${((idx % 7) * 0.45).toFixed(2)}s`,
  };
});

const SKY_SPARKLES = [
  { left: "11%", top: "14%", size: 11, delay: "0s" },
  { left: "24%", top: "8%", size: 9, delay: "0.7s" },
  { left: "38%", top: "19%", size: 12, delay: "1.3s" },
  { left: "61%", top: "11%", size: 10, delay: "0.4s" },
  { left: "77%", top: "22%", size: 13, delay: "1.1s" },
  { left: "89%", top: "13%", size: 10, delay: "0.9s" },
  { left: "17%", top: "41%", size: 10, delay: "1.6s" },
  { left: "82%", top: "44%", size: 11, delay: "0.3s" },
  { left: "48%", top: "6%", size: 9, delay: "1.8s" },
];

function wrapRelativeSlot(index: number, activeIndex: number, total: number): number {
  let diff = (index - activeIndex) % total;
  if (diff < 0) diff += total;
  if (diff > Math.floor(total / 2)) diff -= total;
  return diff;
}

/** Airbrushed radial-gradient volumetric clouds rendered across full showcase height (zero box-edge clipping). */
function SoftCloudMistCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawClouds = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : 820;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const paintPuff = (
        cx: number,
        cy: number,
        radius: number,
        alpha: number,
        tintRgb: string
      ) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        g.addColorStop(0, `rgba(${tintRgb}, ${alpha})`);
        g.addColorStop(0.28, `rgba(${tintRgb}, ${(alpha * 0.72).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${tintRgb}, ${(alpha * 0.36).toFixed(3)})`);
        g.addColorStop(0.78, `rgba(${tintRgb}, ${(alpha * 0.12).toFixed(3)})`);
        g.addColorStop(0.92, `rgba(${tintRgb}, ${(alpha * 0.03).toFixed(3)})`);
        g.addColorStop(1, `rgba(${tintRgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      };

      // Coordinates sit safely within lower 38% of full-height canvas so top edge never clips,
      // and extend slightly past bottom (1.03) with pure puffs (no hard horizontal fillRect band).
      const layers = [
        { count: 38, baseY: 0.64, dip: 0.14, minR: 95, maxR: 175, alpha: 0.12, rgb: "255, 228, 238" },
        { count: 48, baseY: 0.74, dip: 0.12, minR: 85, maxR: 155, alpha: 0.17, rgb: "255, 244, 248" },
        { count: 58, baseY: 0.86, dip: 0.08, minR: 80, maxR: 145, alpha: 0.24, rgb: "255, 255, 255" },
        { count: 42, baseY: 1.0, dip: 0.02, minR: 105, maxR: 175, alpha: 0.22, rgb: "255, 255, 255" },
      ];

      const scaleW = Math.max(0.75, Math.min(1.35, w / 1280));
      for (const layer of layers) {
        for (let i = 0; i < layer.count; i++) {
          const t = i / (layer.count - 1);
          const archDip = Math.sin(t * Math.PI) * layer.dip;
          const x = t * (w + 180) - 90 + (rand() - 0.5) * 40;
          const y = h * (layer.baseY + archDip) + (rand() - 0.5) * 34;
          const r = (layer.minR + rand() * (layer.maxR - layer.minR)) * scaleW;
          const a = layer.alpha * (0.78 + rand() * 0.44);
          paintPuff(x, y, r, a, layer.rgb);
        }
      }
    };

    drawClouds();
    window.addEventListener("resize", drawClouds);
    return () => window.removeEventListener("resize", drawClouds);
  }, []);

  return <canvas ref={canvasRef} className="gc-fan-clouds-canvas" aria-hidden="true" />;
}

export function CatGachaPanel({
  user,
  onUserUpdated,
  onNotify,
  onRequireAuth,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [packKind, setPackKind] = useState<GachaPackKind>("PACK_5");
  const [recentCards, setRecentCards] = useState<CollectibleCardData[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(2);
  const [deckFanned, setDeckFanned] = useState<boolean>(false);
  const pendingToastRef = useRef<string>("");
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setDeckFanned(false);
    let raf1 = 0;
    let raf2 = 0;
    const timer = window.setTimeout(() => {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setDeckFanned(true);
        });
      });
    }, 60);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  const selectedPack = FAN_PACKS[activeIdx] ?? FAN_PACKS[2];

  function shiftActive(delta: -1 | 1) {
    setActiveIdx((prev) => (prev + delta + FAN_PACKS.length) % FAN_PACKS.length);
  }

  async function pullPack(kind: GachaPackKind) {
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    try {
      if (kind === "PRISM_CAPSULE") {
        const res = await apiFetch<{
          user: UserProfile;
          bonusCat?: OwnedCatView;
          message: string;
        }>("/api/shops/items", {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            itemId: "PRISM_YARN_CAPSULE",
          }),
        });
        const drawn: CollectibleCardData[] = res.bonusCat
          ? [
              {
                cat: res.bonusCat,
                nameKo:
                  CAT_BY_TYPE[res.bonusCat.type]?.nameKo ?? res.bonusCat.type,
                dropRate: res.bonusCat.dropRate,
              },
            ]
          : [];
        setPackKind("PRISM_CAPSULE");
        setRecentCards(drawn);
        pendingToastRef.current = res.message;
        onUserUpdated(res.user);
        if (drawn.length > 0) setModalOpen(true);
        return;
      }

      const res = await apiFetch<{
        user: UserProfile;
        gotchaResults: Array<{
          cat: OwnedCatView;
          tier: string;
          nameKo: string;
          dropRate: string;
        }>;
      }>("/api/gotchas", {
        method: "POST",
        body: JSON.stringify({
          username: user.username,
          packId: kind,
        }),
      });

      const drawn: CollectibleCardData[] = res.gotchaResults.map((r) => ({
        cat: r.cat,
        tier: r.tier,
        nameKo: r.nameKo,
        dropRate: r.dropRate,
      }));
      setPackKind(kind);
      setRecentCards(drawn);
      pendingToastRef.current = `${drawn.length}장 입양 완료 · ${res.gotchaResults
        .map((r) => r.nameKo)
        .join(", ")}`;
      onUserUpdated(res.user);
      setModalOpen(true);
    } catch (e) {
      onNotify?.(
        e instanceof Error ? e.message : "고양이 뽑기 실패",
        "error"
      );
    } finally {
      setBusy(false);
    }
  }

  function handleRevealComplete() {
    if (pendingToastRef.current) {
      const msg = pendingToastRef.current;
      pendingToastRef.current = "";
      onNotify?.(msg, "success");
    }
  }

  function handleStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  }

  function handleStagePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      shiftActive(dx < 0 ? 1 : -1);
    }
  }

  const canPullAgain = user ? user.points >= PACK_COST[packKind] : false;

  return (
    <>
      {/* ================= FULL-BLEED 5-CARD TICKET FAN SHOWCASE ================= */}
      <section
        className="gc-fan-showcase"
        aria-label="식빵냥 카드팩 쇼케이스"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            shiftActive(-1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            shiftActive(1);
          }
        }}
      >
        <div className="gc-fan-bg-decor" aria-hidden="true">
          {/* Starfield & Twinkling Sparkles */}
          <div className="gc-fan-starfield">
            {SKY_STARS.map((st) => (
              <span
                key={st.id}
                className={`gc-sky-star ${st.twinkle ? "is-twinkle" : ""}`}
                style={
                  {
                    left: st.left,
                    top: st.top,
                    width: st.size,
                    height: st.size,
                    opacity: st.opacity,
                    animationDelay: st.delay,
                  } as React.CSSProperties
                }
              />
            ))}
            {SKY_SPARKLES.map((sp, i) => (
              <svg
                key={i}
                className="gc-sky-sparkle"
                viewBox="0 0 24 24"
                style={
                  {
                    left: sp.left,
                    top: sp.top,
                    width: sp.size,
                    height: sp.size,
                    animationDelay: sp.delay,
                  } as React.CSSProperties
                }
              >
                <path
                  d="M12 1L14.5 9.5L23 12L14.5 14.5L12 23L9.5 14.5L1 12L9.5 9.5L12 1Z"
                  fill="#FFFFFF"
                />
              </svg>
            ))}
          </div>

          {/* Canvas2D Airbrushed Multi-Layer Clouds */}
          <div className="gc-fan-clouds-wrap">
            <SoftCloudMistCanvas />
          </div>

          <div className="gc-fan-float-badge is-left">
            <CatAvatar type="ODD_EYE_WHITE" size={48} animated={false} />
          </div>
          <div className="gc-fan-float-badge is-right">
            <CatAvatar type="BLACK_WITCH_CAT" size={48} animated={false} />
          </div>
        </div>

        {/* Clean Top Right Points Pill (Floating so center header stays tightly anchored) */}
        <div className="gc-fan-topbar">
          <span className="mention-chip">
            <Sparkles size={13} /> 보유 {(user?.points ?? 0).toLocaleString()}P
          </span>
        </div>

        {/* Center Title & Dynamic Selected Pack Controls */}
        <div className="gc-fan-header">
          <h2 className="gc-fan-title">{selectedPack.titleKo}</h2>
          <p className="gc-fan-desc">{selectedPack.description}</p>

          <div className="gc-fan-cta-bar">
            <button
              type="button"
              className="gc-fan-arrow-btn"
              onClick={() => shiftActive(-1)}
              aria-label="이전 카드팩 보기"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              className="btn-coral gc-fan-buy-cta"
              disabled={busy}
              onClick={() => pullPack(selectedPack.id)}
            >
              {selectedPack.price.toLocaleString()}P로 펫 뽑기
            </button>

            <button
              type="button"
              className="gc-fan-arrow-btn"
              onClick={() => shiftActive(1)}
              aria-label="다음 카드팩 보기"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="gc-fan-meta-pills">
            <span className="gc-fan-meta-chip">{selectedPack.badgeText}</span>
            <span className="gc-fan-meta-chip">{selectedPack.highlightLine}</span>
          </div>
        </div>

        {/* Fanned 5 Ticket Cards Matching Collectible Pokedex Card Shape */}
        <div
          className={`gc-fan-stage ${deckFanned ? "is-fanned" : "is-stacked"}`}
          onPointerDown={handleStagePointerDown}
          onPointerUp={handleStagePointerUp}
        >
          {FAN_PACKS.map((pack, idx) => {
            const slot = wrapRelativeSlot(idx, activeIdx, FAN_PACKS.length);
            const isCenter = slot === 0;
            return (
              <button
                key={pack.id}
                type="button"
                className={`gc-fan-card gc-fan-ticket ${
                  pack.hasHolo ? "gc-holo-A_PLUS" : ""
                } slot-${slot} ${isCenter ? "is-center" : ""}`}
                style={
                  {
                    "--slot": slot,
                    "--abs-slot": Math.abs(slot),
                    "--fan-order": Math.abs(slot),
                    "--card-bg-start": pack.bgStart,
                    "--card-bg-mid": pack.bgMid,
                    "--card-bg-end": pack.bgEnd,
                    "--card-oval": pack.ovalFill,
                    "--card-stub": pack.stubTint,
                    "--card-ink": pack.bodyInk,
                    "--card-doodle": pack.doodleColor,
                    "--card-pill-bg": pack.pillBg,
                    "--card-pill-ink": pack.pillInk,
                    zIndex: 30 - Math.abs(slot) * 6,
                  } as React.CSSProperties
                }
                disabled={busy && isCenter}
                aria-pressed={isCenter}
                aria-label={`${pack.titleKo} (${pack.price.toLocaleString()}P)${
                  isCenter ? " — 클릭해 뽑기" : " — 중앙으로 가져오기"
                }`}
                onClick={() => {
                  if (isCenter) {
                    pullPack(pack.id);
                  } else {
                    setActiveIdx(idx);
                  }
                }}
              >
                <div className="gc-ticket-surface">
                  {/* Left Ticket Stub (~22%) */}
                  <aside className="gc-ticket-stub">
                    <div className="gc-stub-num">{pack.cardNo}</div>
                    <div className="gc-stub-kanji">{pack.stubTag}</div>

                    <div className="gc-stub-stamps" aria-hidden="true">
                      <span className="gc-stub-stamp-pill">
                        <Heart size={9} fill="currentColor" />
                      </span>
                      <span className="gc-stub-stamp-pill">
                        <PawPrint size={9} />
                      </span>
                      <span className="gc-stub-stamp-pill">
                        <Sparkles size={9} />
                      </span>
                    </div>

                    <div className="gc-stub-vertical-copy">
                      GITCAT · {pack.price}P · {pack.cardCountText}
                    </div>
                  </aside>

                  {/* Right Ticket Body (~78%) — top & center hold title, price pill, doodle, and cat so bottom anchors seamlessly into stage floor */}
                  <div className="gc-ticket-body gc-fan-ticket-body">
                    <div className="gc-ticket-oval" aria-hidden="true" />

                    {pack.hasHolo && (
                      <div className="gc-holo-foil" aria-hidden="true" />
                    )}

                    <div className="gc-ticket-head">
                      <div className="gc-ticket-title-stack">
                        <span className="gc-ticket-kicker">
                          {pack.editionLabel}
                        </span>
                        <strong className="gc-ticket-title">
                          {pack.titleKo}
                        </strong>
                      </div>

                      <div className="gc-fan-ticket-topright">
                        <span
                          className={`gc-ticket-tier-tag gc-fan-price-tag ${
                            pack.hasHolo ? "is-rare" : ""
                          }`}
                        >
                          {pack.price.toLocaleString()}P
                        </span>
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
                    </div>

                    <div className="gc-fan-ticket-subrow">
                      <span className="gc-fan-ticket-pill">
                        #{pack.cardNo} · {pack.cardCountText}
                      </span>
                    </div>

                    <div className="gc-ticket-art gc-fan-ticket-art">
                      <CatAvatar type={pack.catType} size={120} />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {recentCards.length > 0 && (
        <div className="ga-subpage-wrap" style={{ paddingBottom: 0 }}>
          <div className="gp-card tinted" style={{ textAlign: "center" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  color: "var(--deep-rose)",
                }}
              >
                방금 뽑은 수집 카드 ({recentCards.length}장) · 마우스를 올리면 3D 홀로그램이 빛나요
              </div>
              <button
                type="button"
                className="btn-lilac"
                style={{ padding: "6px 12px", fontSize: 12 }}
                onClick={() => setModalOpen(true)}
              >
                <Sparkles size={13} /> 모달에서 다시 뜯기
              </button>
            </div>
            <div className="gc-recent-cards-flex">
              {recentCards.map((item, idx) => (
                <CatCollectibleCard
                  key={`${item.cat.id}-${idx}`}
                  item={item}
                  index={idx}
                  size="sm"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <CatGachaModal
        open={modalOpen}
        packKind={packKind}
        cards={recentCards}
        busy={busy}
        canPullAgain={canPullAgain}
        onPullAgain={() => pullPack(packKind)}
        onRevealComplete={handleRevealComplete}
        onClose={() => {
          pendingToastRef.current = "";
          setModalOpen(false);
        }}
      />
    </>
  );
}
