import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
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
  titleKo: string;
  shortTitle: string;
  badgeText: string;
  cardCountText: string;
  price: number;
  description: string;
  highlightLine: string;
  catType: string;
  gradStart: string;
  gradEnd: string;
  glowTint: string;
}

const FAN_PACKS: FanPackSpec[] = [
  {
    id: "PRISM_CAPSULE",
    titleKo: "프리즘 털실 캡슐",
    shortTitle: "Prism",
    badgeText: "희귀 100%",
    cardCountText: "1장 · Lv.3",
    price: 1500,
    description:
      "Lv.3 상태의 A+, S+, 또는 전설 EX 홀로그램 식빵냥을 100% 확정 영입하는 보라빛 캡슐팩입니다.",
    highlightLine: "A+ / S+ / EX 확정",
    catType: "NEBULA_SPACE_CAT",
    gradStart: "#A78BFA",
    gradEnd: "#7C3AED",
    glowTint: "rgba(255, 255, 255, 0.24)",
  },
  {
    id: "SINGLE_1",
    titleKo: "데일리 식빵팩",
    shortTitle: "Daily",
    badgeText: "데일리 단품",
    cardCountText: "1장 · 랜덤",
    price: 500,
    description:
      "부담 없이 가볍게 뜯어보는 기본 카드팩! 일상 식빵냥부터 희귀 코딩냥·우주냥까지 1마리가 합류합니다.",
    highlightLine: "전체 도감 랜덤 1장",
    catType: "CHEESE_CAT",
    gradStart: "#FF98A0",
    gradEnd: "#F95C78",
    glowTint: "rgba(255, 255, 255, 0.24)",
  },
  {
    id: "PACK_5",
    titleKo: "스페셜 5연속팩",
    shortTitle: "5x Special",
    badgeText: "BEST · 300P↓",
    cardCountText: "5장 · A+ 확정",
    price: 2200,
    description:
      "단품 5회 대비 300P 할인! 5장을 한 번에 개봉하며 A+ 이상 반짝이 홀로그램 카드 최소 1장을 보장합니다.",
    highlightLine: "5장 개봉 + A+ 최소 1장 확정",
    catType: "SAKURA_MUNCHKIN",
    gradStart: "#76E4FC",
    gradEnd: "#1CA8E3",
    glowTint: "rgba(255, 255, 255, 0.28)",
  },
  {
    id: "DESSERT_PACK",
    titleKo: "디저트 베이커리팩",
    shortTitle: "Dessert",
    badgeText: "NEW · 픽업",
    cardCountText: "2장 · 카페냥",
    price: 900,
    description:
      "말차 라떼·딸기 우유·카라멜 마키아또·브라우니 등 달콤한 디저트 테마 식빵냥 2장을 픽업 확률로 만납니다.",
    highlightLine: "디저트·카페냥 2장 (A+ 확률 UP)",
    catType: "MATCHA_CREAM_CAT",
    gradStart: "#8BE89B",
    gradEnd: "#22C17A",
    glowTint: "rgba(255, 255, 255, 0.25)",
  },
  {
    id: "DEV_COSMIC_PACK",
    titleKo: "데브 & 코스믹팩",
    shortTitle: "Dev · Star",
    badgeText: "NEW · 희귀↑",
    cardCountText: "2장 · 코딩·우주",
    price: 1100,
    description:
      "TS·Rust·Docker 개발자 고양이와 성운·달토끼·엔젤 우주냥이 모인 프리미엄 테마! 2장을 높은 희귀 확률로 뽑습니다.",
    highlightLine: "코딩·우주냥 2장 (A+/S+ 대폭 UP)",
    catType: "DOCKER_WHALE_CAT",
    gradStart: "#6FA7FF",
    gradEnd: "#3863EB",
    glowTint: "rgba(255, 255, 255, 0.24)",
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
  const [activeIdx, setActiveIdx] = useState<number>(2); // 스페셜 5연속팩 정중앙 시작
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
      // Swipe left -> bring next right card to center; swipe right -> bring prev left card
      shiftActive(dx < 0 ? 1 : -1);
    }
  }

  const canPullAgain = user ? user.points >= PACK_COST[packKind] : false;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* ================= HERO 5-CARD FAN SHOWCASE STAGE ================= */}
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
            <CatAvatar type="ODD_EYE_WHITE" size={44} animated={false} />
          </div>
          <div className="gc-fan-float-badge is-right">
            <CatAvatar type="BLACK_WITCH_CAT" size={44} animated={false} />
          </div>
        </div>

        {/* Top Bar inside Showcase */}
        <div className="gc-fan-topbar">
          <span className="gc-fan-brand-pill">
            <Sparkles size={13} /> POINT CARD SHOP · 5 PACKS
          </span>
          <span className="mention-chip">
            보유 {(user?.points ?? 0).toLocaleString()}P
          </span>
        </div>

        {/* Center Title & Dynamic Selected Pack Controls */}
        <div className="gc-fan-header">
          <div className="gc-fan-kicker">
            카드를 탭하거나 좌우로 스와이프해 원하는 팩을 골라보세요
          </div>
          <h2 className="gc-fan-title">
            {selectedPack.titleKo}
          </h2>
          <p className="gc-fan-desc">{selectedPack.description}</p>

          <div className="gc-fan-cta-bar">
            <button
              type="button"
              className="gc-fan-arrow-btn"
              onClick={() => shiftActive(-1)}
              aria-label="이전 카드팩 보기"
            >
              <ChevronLeft size={17} />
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
              <ChevronRight size={17} />
            </button>
          </div>

          <div className="gc-fan-meta-pills">
            <span className="gc-fan-meta-chip">{selectedPack.badgeText}</span>
            <span className="gc-fan-meta-chip">{selectedPack.highlightLine}</span>
          </div>
        </div>

        {/* Fanned 5-Card Deck Rising From Frame Floor */}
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
                className={`gc-fan-card slot-${slot} ${
                  isCenter ? "is-center" : ""
                }`}
                style={
                  {
                    "--slot": slot,
                    "--abs-slot": Math.abs(slot),
                    "--fan-order": Math.abs(slot),
                    "--card-bg": `linear-gradient(155deg, ${pack.gradStart} 0%, ${pack.gradEnd} 100%)`,
                    "--glow-tint": pack.glowTint,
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
                <div className="gc-fan-card-glow" aria-hidden="true" />

                <div className="gc-fan-card-top">
                  <div className="gc-fan-card-titles">
                    <span className="gc-fan-card-sub">{pack.cardCountText}</span>
                    <span className="gc-fan-card-name">{pack.titleKo}</span>
                  </div>
                  <span className="gc-fan-price-pill">
                    {pack.price.toLocaleString()}P
                  </span>
                </div>

                <div className="gc-fan-card-badge-row">
                  <span className="gc-fan-tag">{pack.badgeText}</span>
                </div>

                <div className="gc-fan-card-cat">
                  <CatAvatar type={pack.catType} size={118} />
                </div>

                <div className="gc-fan-card-bottom-cue">
                  {isCenter ? "클릭해서 개봉 ✨" : pack.shortTitle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {recentCards.length > 0 && (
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
    </div>
  );
}
