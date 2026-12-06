import React, { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { CAT_BY_TYPE } from "../../shared/cats";
import { OwnedCatView } from "../../shared/catSvg";
import { UserProfile, apiFetch } from "../types";
import { CatAvatar } from "./CatAvatar";
import { CatCollectibleCard, CollectibleCardData } from "./CatCollectibleCard";
import { CatGachaModal, GachaPackKind } from "./CatGachaModal";

interface Props {
  user: UserProfile | null;
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onRequireAuth: () => void;
}

const PACK_COST: Record<GachaPackKind, number> = {
  SINGLE_1: 500,
  PACK_5: 2200,
  PRISM_CAPSULE: 1500,
};

export function CatGachaPanel({ user, onUserUpdated, onRequireAuth }: Props) {
  const [busy, setBusy] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [packKind, setPackKind] = useState<GachaPackKind>("SINGLE_1");
  const [recentCards, setRecentCards] = useState<CollectibleCardData[]>([]);
  const pendingToastRef = useRef<string>("");
  const lastPulledUserRef = useRef<UserProfile | null>(null);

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
        lastPulledUserRef.current = res.user;
        pendingToastRef.current = res.message;
        onUserUpdated(res.user);
        if (drawn.length > 0) setModalOpen(true);
        return;
      }

      const count: 1 | 5 = kind === "PACK_5" ? 5 : 1;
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
        body: JSON.stringify({ username: user.username, count }),
      });

      const drawn: CollectibleCardData[] = res.gotchaResults.map((r) => ({
        cat: r.cat,
        tier: r.tier,
        nameKo: r.nameKo,
        dropRate: r.dropRate,
      }));
      setPackKind(kind);
      setRecentCards(drawn);
      lastPulledUserRef.current = res.user;
      pendingToastRef.current = `${count}회 입양 완료 · ${res.gotchaResults
        .map((r) => r.nameKo)
        .join(", ")}`;
      onUserUpdated(res.user);
      setModalOpen(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : "고양이 뽑기 실패");
    } finally {
      setBusy(false);
    }
  }

  function handleRevealComplete() {
    const nextUser = lastPulledUserRef.current ?? user;
    if (pendingToastRef.current && nextUser) {
      const msg = pendingToastRef.current;
      pendingToastRef.current = "";
      onUserUpdated(nextUser, msg);
    }
  }

  const canPullAgain = user ? user.points >= PACK_COST[packKind] : false;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="gp-card">
        <div className="gp-section-head">
          <div>
            <h2 style={{ fontSize: 20 }}>식빵냥 카드팩 뽑기</h2>
            <p className="gp-section-sub">
              포인트로 카드팩을 열고 티켓형 식빵냥 카드를 수집하세요 ·{" "}
              <strong style={{ color: "var(--deep-rose)" }}>
                A+ 이상 등급은 포켓몬 카드 홀로그램 반짝임이 적용됩니다!
              </strong>
            </p>
          </div>
          <span className="mention-chip">
            <Sparkles size={13} /> 보유 {(user?.points ?? 0).toLocaleString()}P
          </span>
        </div>

        <div className="packs-3-grid">
          <div className="gp-pack-card">
            <span className="mention-chip">데일리 단품</span>
            <h3 style={{ fontSize: 20 }}>1회 랜덤 입양</h3>
            <CatAvatar type="CHEESE_CAT" size={82} />
            <p style={{ fontSize: 13, color: "var(--ink-muted)", flex: 1 }}>
              일상 식빵냥(B-)부터 우주냥(S+)까지 1마리를 카드팩으로 맞이합니다.
            </p>
            <div style={{ fontSize: 22, fontWeight: 800, color: "var(--ink-primary)" }}>
              500P
            </div>
            <button
              type="button"
              className="btn-outline"
              style={{ width: "100%" }}
              disabled={busy}
              onClick={() => pullPack("SINGLE_1")}
            >
              1회 카드팩 뽑기
            </button>
          </div>

          <div className="gp-pack-card best">
            <span className="tier-pill tier-EVO">BEST · 300P 할인</span>
            <h3 style={{ fontSize: 21 }}>스페셜 5연속 입양팩</h3>
            <CatAvatar type="SAKURA_MUNCHKIN" size={90} />
            <p style={{ fontSize: 13, color: "var(--ink-secondary)", flex: 1 }}>
              5장 연속 개봉 +{" "}
              <strong>A+ 홀로그램 희귀 코딩냥 최소 1장 100% 확정!</strong>
            </p>
            <div style={{ fontSize: 24, fontWeight: 900, color: "var(--deep-rose)" }}>
              2,200P
            </div>
            <button
              type="button"
              className="btn-coral"
              style={{ width: "100%" }}
              disabled={busy}
              onClick={() => pullPack("PACK_5")}
            >
              <Sparkles size={14} /> 5연속 카드팩 열기
            </button>
          </div>

          <div className="gp-pack-card">
            <span className="mention-chip">홀로그램 희귀 확정</span>
            <h3 style={{ fontSize: 20 }}>프리즘 털실 캡슐</h3>
            <CatAvatar type="NEBULA_SPACE_CAT" size={82} />
            <p style={{ fontSize: 13, color: "var(--ink-muted)", flex: 1 }}>
              Lv.3 상태의 A+, S+, 또는 전설 EX 홀로그램 카드를 100% 확정 뽑기!
            </p>
            <div style={{ fontSize: 22, fontWeight: 800, color: "var(--ink-primary)" }}>
              1,500P
            </div>
            <button
              type="button"
              className="btn-lime"
              style={{ width: "100%" }}
              disabled={busy}
              onClick={() => pullPack("PRISM_CAPSULE")}
            >
              희귀 캡슐 개봉하기
            </button>
          </div>
        </div>
      </div>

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
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
