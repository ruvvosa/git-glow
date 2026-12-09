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
    bgStart: "#A77CFF",
    bgEnd: "#6533E6",
    ovalFill: "#CBB0FF",
    stubTint: "#F7F2FF",
    bodyInk: "#FFFFFF",
    doodleColor: "#EDE2FF",
    pillBg: "rgba(35, 18, 66, 0.72)",
    pillInk: "#FFE27A",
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
    bgStart: "#FF7E9D",
    bgEnd: "#EE4C73",
    ovalFill: "#FFA5BC",
    stubTint: "#FFF4F7",
    bodyInk: "#FFFFFF",
    doodleColor: "#FFE2EB",
    pillBg: "rgba(110, 20, 44, 0.58)",
    pillInk: "#FFF5F8",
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
    bgStart: "#41C9F5",
    bgEnd: "#0E8BC7",
    ovalFill: "#8CE0FC",
    stubTint: "#EFFBFF",
    bodyInk: "#FFFFFF",
    doodleColor: "#D9F5FF",
    pillBg: "rgba(11, 56, 92, 0.62)",
    pillInk: "#FFF3B0",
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
    bgStart: "#56D984",
    bgEnd: "#169E59",
    ovalFill: "#92EDB1",
    stubTint: "#F3FFF6",
    bodyInk: "#FFFFFF",
    doodleColor: "#DCFFE8",
    pillBg: "rgba(12, 68, 38, 0.58)",
    pillInk: "#F0FFF4",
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
    bgStart: "#68A4FF",
    bgEnd: "#3153D8",
    ovalFill: "#94BFFF",
    stubTint: "#EFF6FF",
    bodyInk: "#FFFFFF",
    doodleColor: "#DCEBFF",
    pillBg: "rgba(18, 28, 66, 0.72)",
    pillInk: "#7EFFD4",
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

function wrapRelativeSlot(index: number, activeIndex: number, total: number): number {
  let diff = (index - activeIndex) % total;
  if (diff < 0) diff += total;
  if (diff > Math.floor(total / 2)) diff -= total;
  return diff;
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
          <div className="gc-fan-kicker">
            카드를 탭하거나 좌우로 스와이프해 원하는 팩을 골라보세요
          </div>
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
              <Sparkles size={15} />{" "}
              {selectedPack.price.toLocaleString()}P로{" "}
              {selectedPack.titleKo} 뽑기 →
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
                    <div className="gc-ticket-sunburst" aria-hidden="true" />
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
