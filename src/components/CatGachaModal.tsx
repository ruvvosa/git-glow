import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles, X } from "lucide-react";
import { computeCatTier, type GachaPackId } from "../../shared/cats";
import {
  CatCollectibleCard,
  CollectibleCardData,
  isHoloTier,
} from "./CatCollectibleCard";

export type GachaPackKind = GachaPackId;

interface ConfettiSpec {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
  duration: number;
  color: string;
  w: number;
  h: number;
}

const CONFETTI_COLORS = [
  "#FF878B",
  "#FBB489",
  "#FFE066",
  "#7EE87A",
  "#68C9FF",
  "#B98CFF",
  "#FF7AC6",
];

const PACK_META: Record<
  GachaPackKind,
  {
    badge: string;
    editionTag: string;
    label: string;
    sublabel: string;
    cardCountLabel: string;
    pouchTop: string;
    pouchMid: string;
    pouchBottom: string;
    pouchInk: string;
  }
> = {
  SINGLE_1: {
    badge: "DAILY PACK · 1 CARD",
    editionTag: "DAILY",
    label: "데일리 식빵팩",
    sublabel: "Sweet Loaf Edition",
    cardCountLabel: "1 card",
    pouchTop: "#FFBEA6",
    pouchMid: "#F2D2E1",
    pouchBottom: "#B2DFFA",
    pouchInk: "#3A232B",
  },
  PACK_5: {
    badge: "SPECIAL PACK · 5 CARDS",
    editionTag: "BEST 5X",
    label: "스페셜 5연속팩",
    sublabel: "A+ Holo Guaranteed",
    cardCountLabel: "5 cards",
    pouchTop: "#9BD9FF",
    pouchMid: "#CFD9FB",
    pouchBottom: "#FFB8D2",
    pouchInk: "#1B2E46",
  },
  DESSERT_PACK: {
    badge: "DESSERT PICKUP · 2 CARDS",
    editionTag: "BAKERY",
    label: "디저트 베이커리",
    sublabel: "Sweet Cafe Collection",
    cardCountLabel: "2 cards",
    pouchTop: "#AAECCD",
    pouchMid: "#F4ECC8",
    pouchBottom: "#FFBFCF",
    pouchInk: "#1D3629",
  },
  DEV_COSMIC_PACK: {
    badge: "DEV & COSMIC · 2 CARDS",
    editionTag: "ASTRO",
    label: "데브 & 코스믹",
    sublabel: "Rare Coder & Astro Boost",
    cardCountLabel: "2 cards",
    pouchTop: "#AAC4FF",
    pouchMid: "#DDD0F8",
    pouchBottom: "#FFC69E",
    pouchInk: "#1E294D",
  },
  PRISM_CAPSULE: {
    badge: "RARE CAPSULE · LV.3",
    editionTag: "PRISM",
    label: "프리즘 캡슐",
    sublabel: "A+ / S+ / EX Foil",
    cardCountLabel: "1 holo card",
    pouchTop: "#C8B4FF",
    pouchMid: "#E4CDF2",
    pouchBottom: "#FFE0A8",
    pouchInk: "#352254",
  },
};

function makeZigZagPoints(width: number, teeth: number, up: boolean): string {
  const step = width / teeth;
  const pts: string[] = [];
  for (let i = 0; i <= teeth; i++) {
    const x = (i * step).toFixed(1);
    const y = i % 2 === 0 ? (up ? "10" : "0") : up ? "0" : "10";
    pts.push(`${x},${y}`);
  }
  if (up) {
    pts.push(`${width},12`, `0,12`);
  } else {
    pts.push(`${width},-2`, `0,-2`);
  }
  return pts.join(" ");
}

const TOP_TEETH = makeZigZagPoints(232, 24, true);
const BOTTOM_TEETH = makeZigZagPoints(232, 24, false);

interface Props {
  open: boolean;
  packKind: GachaPackKind;
  cards: CollectibleCardData[];
  busy?: boolean;
  canPullAgain?: boolean;
  onPullAgain?: () => void;
  onRevealComplete?: () => void;
  onClose: () => void;
}

export function CatGachaModal({
  open,
  packKind,
  cards,
  busy = false,
  canPullAgain = false,
  onPullAgain,
  onRevealComplete,
  onClose,
}: Props) {
  const [phase, setPhase] = useState<
    "SEALED" | "TEARING" | "BURSTING" | "REVEALED"
  >("SEALED");
  const [tearPct, setTearPct] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hoverCorner, setHoverCorner] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const revealFiredRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const confetti = useMemo<ConfettiSpec[]>(() => {
    return Array.from({ length: 38 }, (_, i) => {
      const spread = (i - 18.5) / 18.5;
      const dx = Math.round(spread * 330 + Math.sin(i * 2.1) * 42);
      const dy = Math.round(-165 - (1 - Math.abs(spread) * 0.4) * 145 - (i % 5) * 18);
      return {
        id: i,
        dx,
        dy,
        rot: Math.round((i % 2 === 0 ? 1 : -1) * (180 + (i * 47) % 360)),
        delay: (i % 6) * 24,
        duration: 1250 + (i % 5) * 180,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 6 + (i % 4) * 2,
        h: 10 + (i % 3) * 3,
      };
    });
  }, [cards]);

  function clearTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  useEffect(() => {
    clearTimers();
    if (!open) return;
    setPhase("SEALED");
    setTearPct(0);
    setDragging(false);
    setHoverCorner(false);
    setFocusedIdx(null);
    revealFiredRef.current = false;
    return clearTimers;
  }, [open, cards]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || cards.length === 0) return null;

  const meta = PACK_META[packKind];
  const rareCount = cards.filter((c) =>
    isHoloTier(computeCatTier(c.dropRate ?? c.cat.dropRate, c.cat.grade))
  ).length;

  function triggerOpenSequence() {
    if (phase === "BURSTING" || phase === "REVEALED") return;
    clearTimers();
    setPhase("TEARING");
    setDragging(false);

    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      setTearPct(1);
      setPhase("REVEALED");
      if (!revealFiredRef.current) {
        revealFiredRef.current = true;
        onRevealComplete?.();
      }
      return;
    }

    setTearPct(1);
    const t1 = window.setTimeout(() => {
      setPhase("BURSTING");
    }, 340);
    const t2 = window.setTimeout(() => {
      setPhase("REVEALED");
      if (!revealFiredRef.current) {
        revealFiredRef.current = true;
        onRevealComplete?.();
      }
    }, 520);
    timersRef.current.push(t1, t2);
  }

  function handleStripPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== "SEALED" && phase !== "TEARING") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setPhase("TEARING");
    updateTearFromPointer(e.clientX);
  }

  function updateTearFromPointer(clientX: number) {
    const el = stripRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = (clientX - rect.left) / Math.max(rect.width, 1);
    const clamped = Math.min(Math.max(raw, 0.08), 1);
    setTearPct(clamped);
    if (clamped >= 0.64) {
      triggerOpenSequence();
    }
  }

  function handleStripPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    updateTearFromPointer(e.clientX);
  }

  function handleStripPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragging(false);
    // Single click / tap without dragging far still opens smoothly!
    if (tearPct < 0.64) {
      triggerOpenSequence();
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }

  function handleStripPointerCancel(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragging(false);
    if (phase === "TEARING") {
      setTearPct(0);
      setPhase("SEALED");
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  }

  function handleReplayAnimation() {
    clearTimers();
    setPhase("SEALED");
    setTearPct(0);
    setDragging(false);
    setFocusedIdx(null);
  }

  const cardSize: "sm" | "md" | "lg" =
    cards.length === 1 ? "lg" : cards.length === 2 ? "md" : "sm";
  const archTilts = cards.length === 2 ? [-3, 3] : [-4, -1.8, 0, 1.8, 4];
  const archOffsets = cards.length === 2 ? [4, 4] : [10, 3, 0, 3, 10];

  return (
    <div
      className="gc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="고양이 카드팩 뽑기 모달"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === "REVEALED") {
          onClose();
        }
      }}
    >
      <div className="gc-bonbon-modal">
        {/* Top Floating Controls matching Bonbon */}
        <div className="gc-bonbon-top-bar">
          <span className="gc-bonbon-pill">{meta.badge}</span>
          <button
            type="button"
            className="gc-bonbon-close-btn"
            onClick={onClose}
            aria-label="모달 닫기"
          >
            <X size={18} />
          </button>
        </div>

        {/* Interactive Warm Studio Stage */}
        <div className="gc-bonbon-stage">
          {/* Rainbow Burst Wave (erupts when torn) */}
          {(phase === "BURSTING" || phase === "REVEALED") && (
            <div
              className={`gc-rainbow-burst ${
                phase === "REVEALED" ? "is-fading" : ""
              }`}
              aria-hidden="true"
            />
          )}

          {/* Confetti Explosion */}
          {(phase === "BURSTING" || phase === "REVEALED") && (
            <div className="gc-confetti-layer" aria-hidden="true">
              {confetti.map((piece) => (
                <span
                  key={piece.id}
                  className="gc-confetti-piece"
                  style={
                    {
                      background: piece.color,
                      width: piece.w,
                      height: piece.h,
                      "--dx": `${piece.dx}px`,
                      "--dy": `${piece.dy}px`,
                      "--rot": `${piece.rot}deg`,
                      "--delay": `${piece.delay}ms`,
                      "--dur": `${piece.duration}ms`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* SEALED / TEARING FOIL PACK */}
          {(phase === "SEALED" || phase === "TEARING" || phase === "BURSTING") && (
            <div
              className={`gc-foil-pack-wrap ${
                phase === "BURSTING" ? "is-dropping" : ""
              }`}
            >
              <div
                className="gc-foil-pack"
                style={
                  {
                    "--pouch-top": meta.pouchTop,
                    "--pouch-mid": meta.pouchMid,
                    "--pouch-bottom": meta.pouchBottom,
                    "--pouch-ink": meta.pouchInk,
                    "--tear": tearPct,
                  } as React.CSSProperties
                }
              >
                {/* Rainbow light leaking through the opening seam as user tears */}
                <div
                  className="gc-pack-seam-glow"
                  style={{ opacity: Math.min(tearPct * 1.4, 1) }}
                  aria-hidden="true"
                />

                {/* Top Torn Foil Strip */}
                <div
                  ref={stripRef}
                  className={`gc-foil-tear-strip ${
                    hoverCorner ? "is-corner-curled" : ""
                  } ${phase === "BURSTING" ? "is-severed" : ""}`}
                  style={
                    {
                      "--tear-rot": `${-tearPct * 24}deg`,
                      "--tear-x": `${tearPct * 26}px`,
                      "--tear-y": `${-tearPct * 24}px`,
                    } as React.CSSProperties
                  }
                  onPointerEnter={() => setHoverCorner(true)}
                  onPointerLeave={() => setHoverCorner(false)}
                  onPointerDown={handleStripPointerDown}
                  onPointerMove={handleStripPointerMove}
                  onPointerUp={handleStripPointerUp}
                  onPointerCancel={handleStripPointerCancel}
                  role="button"
                  tabIndex={0}
                  aria-label="카드팩 뜯기 (클릭 또는 오른쪽으로 드래그)"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      triggerOpenSequence();
                    }
                  }}
                >
                  <svg
                    className="gc-teeth-top"
                    viewBox="0 0 232 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <polygon points={TOP_TEETH} fill={meta.pouchTop} />
                  </svg>
                  <div className="gc-strip-corner-cue" aria-hidden="true" />
                  <div className="gc-tear-guide">
                    <span>TEAR ALONG HERE →</span>
                  </div>
                </div>

                {/* Main Foil Body (clicking body also triggers tear cleanly!) */}
                <div
                  className="gc-foil-body"
                  onClick={() => {
                    if (phase === "SEALED") triggerOpenSequence();
                  }}
                >
                  <div className="gc-foil-sheen" aria-hidden="true" />
                  <div className="gc-foil-header">
                    <span className="gc-foil-brand">gitcat</span>
                    <span className="gc-foil-edition">{meta.editionTag}</span>
                  </div>

                  {/* Center glossy iridescent loaf medallion (inspired by bonbon candy center) */}
                  <div className="gc-foil-emblem" aria-hidden="true">
                    <div className="gc-foil-medallion">
                      <Sparkles size={30} color="#FFFFFF" strokeWidth={2.2} />
                    </div>
                  </div>

                  <div className="gc-foil-footer">
                    <span>{meta.label}</span>
                    <strong>{meta.cardCountLabel}</strong>
                  </div>

                  <svg
                    className="gc-teeth-bottom"
                    viewBox="0 0 232 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <polygon points={BOTTOM_TEETH} fill={meta.pouchBottom} />
                  </svg>
                </div>
              </div>

              <div className="gc-pack-shadow" aria-hidden="true" />

              {phase === "SEALED" && (
                <button
                  type="button"
                  className="gc-pack-hint-pill"
                  onClick={triggerOpenSequence}
                >
                  상단 점선을 드래그하거나 팩을 클릭해 뜯어보세요 ✨
                </button>
              )}
            </div>
          )}

          {/* REVEALED COLLECTIBLE CARDS (1 Centered or 5 Arched Row) */}
          {phase === "REVEALED" && (
            <div className="gc-revealed-stage">
              <div className="gc-revealed-headline">
                {rareCount > 0 ? (
                  <span className="gc-rare-announce">
                    <Sparkles size={15} /> 희귀 홀로그램 식빵냥{" "}
                    <strong>{rareCount}장</strong> 획득! 카드를 움직여 반짝임을 확인해 보세요
                  </span>
                ) : (
                  <span className="gc-normal-announce">
                    새로운 식빵냥 {cards.length}마리가 놀이터에 합류했어요!
                  </span>
                )}
              </div>

              <div
                className={`gc-cards-row ${
                  cards.length === 1 ? "is-single" : "is-fan"
                }`}
              >
                {cards.map((item, idx) => {
                  const total = cards.length;
                  const rot =
                    total === 5 || total === 2 ? archTilts[idx] ?? 0 : 0;
                  const offY =
                    total === 5 || total === 2 ? archOffsets[idx] ?? 0 : 0;
                  return (
                    <CatCollectibleCard
                      key={`${item.cat.id}-${idx}`}
                      item={item}
                      index={idx}
                      size={cardSize}
                      restingTiltDeg={focusedIdx === idx ? 0 : rot}
                      restingOffsetY={focusedIdx === idx ? -8 : offY}
                      launchDelayMs={idx * 75}
                      animateIn
                      onSelect={() =>
                        setFocusedIdx((cur) => (cur === idx ? null : idx))
                      }
                    />
                  );
                })}
              </div>

              <div className="gc-revealed-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={handleReplayAnimation}
                >
                  <RotateCcw size={14} /> 팩 다시 뜯어보기
                </button>
                {canPullAgain && onPullAgain && (
                  <button
                    type="button"
                    className="btn-lilac"
                    disabled={busy}
                    onClick={onPullAgain}
                  >
                    <Sparkles size={14} /> 한 번 더 뽑기
                  </button>
                )}
                <button type="button" className="btn-coral" onClick={onClose}>
                  수집 완료 · 확인
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
