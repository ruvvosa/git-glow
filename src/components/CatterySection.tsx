import React, { useState } from "react";
import {
  Sparkles,
  Heart,
  Flame,
  Eye,
  EyeOff,
  Check,
  Crown,
  Plus,
} from "lucide-react";
import { CAT_BY_TYPE, CatSpecies } from "../../shared/cats";
import { OwnedCatView } from "../../shared/catSvg";
import { UserProfile, apiFetch } from "../types";
import { CatAvatar, TierBadge } from "./CatAvatar";

interface Props {
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onRequireAuth: () => void;
}

export function CatterySection({
  user,
  catalogCats,
  onUserUpdated,
  onRequireAuth,
}: Props) {
  const [subView, setSubView] = useState<"CARE" | "ADOPT">("CARE");
  const [filterMode, setFilterMode] = useState<"ALL" | "WALKING" | "EVOLVABLE">(
    "ALL"
  );
  const [mergeMode, setMergeMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gachaDrops, setGachaDrops] = useState<
    Array<{ cat: OwnedCatView; tier: string; nameKo: string; dropRate: string }>
  >([]);
  const [mergeTargetId, setMergeTargetId] = useState<string>("");
  const [mergeMaterialIds, setMergeMaterialIds] = useState<string[]>([]);

  async function handleGacha(count: 1 | 5) {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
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
      setGachaDrops(res.gotchaResults);
      onUserUpdated(
        res.user,
        `${count}회 입양 완료 · ${res.gotchaResults
          .map((r) => r.nameKo)
          .join(", ")}`
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "뽑기 오류");
    } finally {
      setBusy(false);
    }
  }

  async function handlePrismPack() {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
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
      if (res.bonusCat) {
        const sp = CAT_BY_TYPE[res.bonusCat.type];
        setGachaDrops([
          {
            cat: res.bonusCat,
            tier: "A_PLUS",
            nameKo: sp?.nameKo ?? res.bonusCat.type,
            dropRate: res.bonusCat.dropRate,
          },
        ]);
      }
      onUserUpdated(res.user, res.message);
    } catch (e) {
      alert(e instanceof Error ? e.message : "캡슐 구매 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleGroom(catId: string) {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        `/api/cats/${catId}/groom`,
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      onUserUpdated(res.user, "츄르 급여 완료 · 레벨이 +1 올랐습니다.");
    } catch (e) {
      alert(e instanceof Error ? e.message : "간식 주기 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleVisible(catId: string) {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        `/api/cats/${catId}/visibility`,
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      onUserUpdated(res.user, "놀이터 산책 배치를 변경했습니다.");
    } catch (e) {
      alert(e instanceof Error ? e.message : "배치 변경 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleEvolve(catId: string) {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{
        user: UserProfile;
        evolvedCat: OwnedCatView;
      }>(`/api/personas/${catId}/evolution`, {
        method: "POST",
        body: JSON.stringify({ username: user.username }),
      });
      const evolvedName =
        CAT_BY_TYPE[res.evolvedCat.type]?.nameKo ?? res.evolvedCat.type;
      onUserUpdated(res.user, `${evolvedName}(EVO)으로 진화했습니다!`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "진화 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleMerge() {
    if (!user || !mergeTargetId || mergeMaterialIds.length === 0) return;
    setBusy(true);
    try {
      const res = await apiFetch<{
        user: UserProfile;
        upgradedCat: OwnedCatView;
        gainedLevels: number;
      }>("/api/personas/merges", {
        method: "PUT",
        body: JSON.stringify({
          username: user.username,
          increasePersonaId: mergeTargetId,
          deletePersonaIds: mergeMaterialIds,
        }),
      });
      setMergeMaterialIds([]);
      setMergeTargetId("");
      setMergeMode(false);
      onUserUpdated(
        res.user,
        `합성 완료 · +${res.gainedLevels} 레벨 상승 (Lv.${res.upgradedCat.level})`
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "합성 실패");
    } finally {
      setBusy(false);
    }
  }

  function handleCardMergeClick(catId: string) {
    if (!mergeTargetId) {
      setMergeTargetId(catId);
      return;
    }
    if (mergeTargetId === catId) {
      setMergeTargetId("");
      setMergeMaterialIds([]);
      return;
    }
    setMergeMaterialIds((prev) =>
      prev.includes(catId) ? prev.filter((x) => x !== catId) : [...prev, catId]
    );
  }

  const allCats = user?.cats ?? [];
  const filteredCats = allCats.filter((c) => {
    if (filterMode === "WALKING") return c.visible;
    if (filterMode === "EVOLVABLE")
      return c.level >= 10 && c.grade !== "EVOLUTION";
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Clean Sub-View Toolbar */}
      <div className="gp-toolbar">
        <div className="gp-segmented">
          <button
            type="button"
            className={`gp-seg-btn ${subView === "CARE" ? "active" : ""}`}
            onClick={() => setSubView("CARE")}
          >
            내 고양이 돌보기 ({allCats.length})
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${subView === "ADOPT" ? "active" : ""}`}
            onClick={() => setSubView("ADOPT")}
          >
            새 고양이 입양 · 뽑기
          </button>
        </div>

        {subView === "CARE" && user && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div className="gp-segmented">
              <button
                type="button"
                className={`gp-seg-btn ${filterMode === "ALL" ? "active" : ""}`}
                style={{ padding: "6px 12px", fontSize: 12.5 }}
                onClick={() => setFilterMode("ALL")}
              >
                전체
              </button>
              <button
                type="button"
                className={`gp-seg-btn ${filterMode === "WALKING" ? "active" : ""}`}
                style={{ padding: "6px 12px", fontSize: 12.5 }}
                onClick={() => setFilterMode("WALKING")}
              >
                산책 중
              </button>
              <button
                type="button"
                className={`gp-seg-btn ${filterMode === "EVOLVABLE" ? "active" : ""}`}
                style={{ padding: "6px 12px", fontSize: 12.5 }}
                onClick={() => setFilterMode("EVOLVABLE")}
              >
                진화 가능
              </button>
            </div>

            {allCats.length >= 2 && (
              <button
                type="button"
                className={mergeMode ? "btn-coral" : "btn-lime"}
                onClick={() => {
                  setMergeMode((m) => !m);
                  setMergeTargetId("");
                  setMergeMaterialIds([]);
                }}
              >
                <Flame size={14} />
                {mergeMode ? "합성 모드 닫기" : "합성 레벨업 모드"}
              </button>
            )}

            <button
              type="button"
              className="btn-lilac"
              onClick={() => setSubView("ADOPT")}
            >
              <Plus size={14} /> 새 냥이 입양
            </button>
          </div>
        )}
      </div>

      {/* Interactive Merge Guide Bar */}
      {subView === "CARE" && mergeMode && user && (
        <div
          className="gp-card tinted"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            padding: "14px 18px",
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-primary)" }}>
            {!mergeTargetId
              ? "1단계: 레벨업할 [주인공 고양이] 카드를 먼저 클릭해 주세요."
              : mergeMaterialIds.length === 0
              ? "2단계: 함께 합칠 [재료 고양이] 카드를 1마리 이상 클릭해 주세요."
              : `준비 완료: 재료 ${mergeMaterialIds.length}마리를 합쳐 단숨에 레벨업합니다!`}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {mergeTargetId && (
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setMergeTargetId("");
                  setMergeMaterialIds([]);
                }}
              >
                선택 초기화
              </button>
            )}
            <button
              type="button"
              className="btn-coral"
              disabled={busy || !mergeTargetId || mergeMaterialIds.length === 0}
              onClick={handleMerge}
            >
              <Flame size={14} /> 재료 {mergeMaterialIds.length}마리 합성 실행
            </button>
          </div>
        </div>
      )}

      {/* SUBVIEW A: MY CATS CARE GRID */}
      {subView === "CARE" && (
        <>
          {!user ? (
            <div
              className="gp-card tinted"
              style={{ textAlign: "center", padding: "36px 24px" }}
            >
              <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                상단에서 GitHub 아이디를 연동하면 커밋 수만큼 식빵냥과 환영 포인트가 지급됩니다.
              </p>
              <button type="button" className="btn-coral" onClick={onRequireAuth}>
                GitHub 아이디 연동하기
              </button>
            </div>
          ) : filteredCats.length === 0 ? (
            <div
              className="gp-card tinted"
              style={{ textAlign: "center", padding: "32px 20px" }}
            >
              <p style={{ fontSize: 14, color: "var(--ink-muted)", fontWeight: 600 }}>
                해당 조건에 맞는 고양이가 없습니다.
              </p>
            </div>
          ) : (
            <div className="cats-grid">
              {filteredCats.map((cat) => {
                const species = CAT_BY_TYPE[cat.type] ?? catalogCats[0];
                const isMergeBase = mergeTargetId === cat.id;
                const isMergeMat = mergeMaterialIds.includes(cat.id);
                const canEvolve = cat.level >= 10 && cat.grade !== "EVOLUTION";

                return (
                  <div
                    key={cat.id}
                    className={`gp-cat-card ${
                      isMergeBase
                        ? "merge-base"
                        : isMergeMat
                        ? "merge-mat"
                        : ""
                    }`}
                    onClick={
                      mergeMode ? () => handleCardMergeClick(cat.id) : undefined
                    }
                    style={{ cursor: mergeMode ? "pointer" : "default" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <TierBadge dropRate={cat.dropRate} grade={cat.grade} />
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          color: cat.visible
                            ? "var(--deep-rose)"
                            : "var(--ink-muted)",
                        }}
                      >
                        Lv.{cat.level} · {cat.visible ? "산책 중" : "휴식 중"}
                        {user.guildCatId === cat.id ? " · 길드대표" : ""}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className="gp-avatar-stage">
                        <CatAvatar type={cat.type} size={58} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 15.5,
                            color: "var(--ink-primary)",
                          }}
                        >
                          {species.nameKo}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--ink-muted)",
                            marginTop: 2,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {species.tagline}
                        </div>
                      </div>
                    </div>

                    {mergeMode ? (
                      <div
                        style={{
                          marginTop: "auto",
                          padding: "7px 12px",
                          borderRadius: 999,
                          textAlign: "center",
                          fontSize: 12.5,
                          fontWeight: 800,
                          background: isMergeBase
                            ? "var(--deep-rose)"
                            : isMergeMat
                            ? "var(--peach-fuzz)"
                            : "var(--bg-tint)",
                          color: isMergeBase ? "#ffffff" : "var(--ink-primary)",
                        }}
                      >
                        {isMergeBase ? (
                          "★ 합성 주인공 선택됨"
                        ) : isMergeMat ? (
                          <>
                            <Check size={13} style={{ verticalAlign: "middle" }} /> 재료 선택됨
                          </>
                        ) : !mergeTargetId ? (
                          "클릭하여 주인공 지정"
                        ) : (
                          "클릭하여 재료 추가"
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          marginTop: "auto",
                        }}
                      >
                        <button
                          type="button"
                          className="btn-lilac"
                          style={{ flex: 1, padding: "7px 10px", fontSize: 12.5 }}
                          disabled={busy}
                          onClick={() => handleGroom(cat.id)}
                        >
                          <Heart size={13} fill="#C45259" color="#C45259" /> 츄르 · 150P
                        </button>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: "7px 11px", fontSize: 12 }}
                          disabled={busy}
                          onClick={() => handleToggleVisible(cat.id)}
                          title="놀이터 산책 배치 토글"
                        >
                          {cat.visible ? (
                            <>
                              <EyeOff size={13} /> 휴식
                            </>
                          ) : (
                            <>
                              <Eye size={13} /> 산책
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {!mergeMode && canEvolve && (
                      <button
                        type="button"
                        className="btn-coral"
                        style={{ width: "100%", padding: "8px 12px", fontSize: 12.5 }}
                        disabled={busy}
                        onClick={() => handleEvolve(cat.id)}
                      >
                        <Crown size={14} /> Lv.10 궁극 진화하기
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SUBVIEW B: ADOPTION PACKS */}
      {subView === "ADOPT" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="packs-3-grid">
            <div className="gp-pack-card">
              <span className="mention-chip">데일리 단품</span>
              <h3 style={{ fontSize: 20 }}>1회 랜덤 입양</h3>
              <CatAvatar type="CHEESE_CAT" size={82} />
              <p style={{ fontSize: 13, color: "var(--ink-muted)", flex: 1 }}>
                일상 식빵냥(B-)부터 우주냥(S+)까지 1마리를 랜덤으로 맞이합니다.
              </p>
              <div style={{ fontSize: 22, fontWeight: 800, color: "var(--ink-primary)" }}>
                500P
              </div>
              <button
                type="button"
                className="btn-outline"
                style={{ width: "100%" }}
                disabled={busy}
                onClick={() => handleGacha(1)}
              >
                1회 입양하기
              </button>
            </div>

            <div className="gp-pack-card best">
              <span className="tier-pill tier-EVO">BEST · 300P 할인</span>
              <h3 style={{ fontSize: 21 }}>스페셜 5연속 입양팩</h3>
              <CatAvatar type="SAKURA_MUNCHKIN" size={90} />
              <p style={{ fontSize: 13, color: "var(--ink-secondary)", flex: 1 }}>
                5마리 연속 입양 + <strong>A+ 희귀 코딩냥 이상 최소 1마리 100% 확정!</strong>
              </p>
              <div style={{ fontSize: 24, fontWeight: 900, color: "var(--deep-rose)" }}>
                2,200P
              </div>
              <button
                type="button"
                className="btn-coral"
                style={{ width: "100%" }}
                disabled={busy}
                onClick={() => handleGacha(5)}
              >
                <Sparkles size={14} /> 5연속 입양하기
              </button>
            </div>

            <div className="gp-pack-card">
              <span className="mention-chip">희귀 확정 캡슐</span>
              <h3 style={{ fontSize: 20 }}>프리즘 털실 캡슐</h3>
              <CatAvatar type="NEBULA_SPACE_CAT" size={82} />
              <p style={{ fontSize: 13, color: "var(--ink-muted)", flex: 1 }}>
                Lv.3 상태의 A+, S+, 또는 전설 EX 고양이를 100% 확정 입양합니다.
              </p>
              <div style={{ fontSize: 22, fontWeight: 800, color: "var(--ink-primary)" }}>
                1,500P
              </div>
              <button
                type="button"
                className="btn-lime"
                style={{ width: "100%" }}
                disabled={busy}
                onClick={handlePrismPack}
              >
                희귀 확정 입양하기
              </button>
            </div>
          </div>

          {gachaDrops.length > 0 && (
            <div className="gp-card tinted" style={{ textAlign: "center" }}>
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 800,
                  color: "var(--deep-rose)",
                  marginBottom: 12,
                }}
              >
                방금 새로 합류한 식빵냥 ({gachaDrops.length}마리)
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                {gachaDrops.map((item) => (
                  <div
                    key={item.cat.id}
                    className="gp-card"
                    style={{ width: 132, padding: 12, textAlign: "center" }}
                  >
                    <CatAvatar type={item.cat.type} size={64} />
                    <div style={{ fontSize: 13, fontWeight: 800, margin: "6px 0 4px" }}>
                      {item.nameKo}
                    </div>
                    <TierBadge dropRate={item.dropRate} grade={item.cat.grade} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
