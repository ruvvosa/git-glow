import React, { useMemo, useState } from "react";
import {
  Flame,
  Eye,
  EyeOff,
  Check,
  Crown,
  Heart,
  BookOpen,
  Lock,
} from "lucide-react";
import { CAT_BY_TYPE, CatSpecies } from "../../shared/cats";
import { OwnedCatView } from "../../shared/catSvg";
import { UserProfile, apiFetch } from "../types";
import { CatAvatar, TierBadge } from "./CatAvatar";
import { CatCollectibleCard } from "./CatCollectibleCard";
import { CatGachaPanel } from "./CatGachaPanel";

interface Props {
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onRequireAuth: () => void;
}

export function CatterySection({
  user,
  catalogCats,
  onUserUpdated,
  onNotify,
  onRequireAuth,
}: Props) {
  const [subView, setSubView] = useState<"CARE" | "DEX" | "ADOPT">("CARE");
  const [dexFilter, setDexFilter] = useState<"ALL" | "OWNED" | "MISSING">("ALL");
  const [filterMode, setFilterMode] = useState<"ALL" | "WALKING" | "EVOLVABLE">(
    "ALL"
  );
  const [mergeMode, setMergeMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState<string>("");
  const [mergeMaterialIds, setMergeMaterialIds] = useState<string[]>([]);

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
      onNotify?.(e instanceof Error ? e.message : "간식 주기 실패", "error");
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
      onNotify?.(e instanceof Error ? e.message : "배치 변경 실패", "error");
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
      onNotify?.(e instanceof Error ? e.message : "진화 실패", "error");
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
      onNotify?.(e instanceof Error ? e.message : "합성 실패", "error");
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
  const ownedByType = useMemo(() => {
    const map = new Map<string, { count: number; topCat: OwnedCatView }>();
    for (const c of allCats) {
      const existing = map.get(c.type);
      if (!existing) {
        map.set(c.type, { count: 1, topCat: c });
      } else {
        existing.count += 1;
        if (c.level > existing.topCat.level) {
          existing.topCat = c;
        }
      }
    }
    return map;
  }, [allCats]);

  const visiblePokedexCats = useMemo(
    () =>
      catalogCats.filter(
        (sp) => (!sp.adminOnly && !sp.secretOnly) || ownedByType.has(sp.type)
      ),
    [catalogCats, ownedByType]
  );

  const dexPct =
    visiblePokedexCats.length > 0
      ? Math.round((ownedByType.size / visiblePokedexCats.length) * 100)
      : 0;

  const filteredDexEntries = visiblePokedexCats
    .map((sp, idx) => ({ sp, idx, owned: ownedByType.get(sp.type) }))
    .filter(({ owned }) => {
      if (dexFilter === "OWNED") return Boolean(owned);
      if (dexFilter === "MISSING") return !owned;
      return true;
    });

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
            className={`gp-seg-btn ${subView === "DEX" ? "active" : ""}`}
            onClick={() => setSubView("DEX")}
          >
            <BookOpen size={14} /> 수집 도감 ({ownedByType.size}/{visiblePokedexCats.length})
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

      {/* SUBVIEW C: 27-SPECIES COLLECTIBLE POKEDEX */}
      {subView === "DEX" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="gp-card">
            <div className="gp-section-head">
              <div>
                <h2 style={{ fontSize: 20 }}>식빵냥 수집 도감</h2>
                <p className="gp-section-sub">
                  전체 {visiblePokedexCats.length}종 중{" "}
                  <strong style={{ color: "var(--deep-rose)" }}>
                    {ownedByType.size}종
                  </strong>{" "}
                  수집 완료 ({dexPct}%) · 보유한 고양이는 홀로그램 수집 카드로 감상할 수 있어요
                </p>
              </div>

              <div className="gp-segmented">
                <button
                  type="button"
                  className={`gp-seg-btn ${dexFilter === "ALL" ? "active" : ""}`}
                  style={{ padding: "6px 12px", fontSize: 12.5 }}
                  onClick={() => setDexFilter("ALL")}
                >
                  전체 ({visiblePokedexCats.length})
                </button>
                <button
                  type="button"
                  className={`gp-seg-btn ${dexFilter === "OWNED" ? "active" : ""}`}
                  style={{ padding: "6px 12px", fontSize: 12.5 }}
                  onClick={() => setDexFilter("OWNED")}
                >
                  보유 중 ({ownedByType.size})
                </button>
                <button
                  type="button"
                  className={`gp-seg-btn ${dexFilter === "MISSING" ? "active" : ""}`}
                  style={{ padding: "6px 12px", fontSize: 12.5 }}
                  onClick={() => setDexFilter("MISSING")}
                >
                  미보유 ({Math.max(0, visiblePokedexCats.length - ownedByType.size)})
                </button>
              </div>
            </div>

            <div className="gp-progress-track" style={{ height: 10, marginTop: 0 }}>
              <div
                className="gp-progress-fill"
                style={{ width: `${dexPct}%`, transition: "width 0.3s ease" }}
              />
            </div>
          </div>

          {filteredDexEntries.length === 0 ? (
            <div
              className="gp-card tinted"
              style={{ textAlign: "center", padding: "32px 20px" }}
            >
              <p style={{ fontSize: 14, color: "var(--ink-muted)", fontWeight: 600 }}>
                {dexFilter === "MISSING"
                  ? "모든 식빵냥 도감을 100% 완성했어요!"
                  : "조건에 해당하는 도감 항목이 없습니다."}
              </p>
            </div>
          ) : (
            <div className="gc-dex-grid">
              {filteredDexEntries.map(({ sp, idx, owned }) => {
                const cardNo = String(idx + 1).padStart(2, "0");
                if (owned) {
                  return (
                    <div key={sp.type} className="gc-dex-owned-wrap">
                      <span className="gc-dex-count-badge">×{owned.count}</span>
                      <CatCollectibleCard
                        item={{
                          cat: owned.topCat,
                          nameKo: sp.nameKo,
                          dropRate: sp.dropRate,
                        }}
                        index={idx}
                        size="sm"
                      />
                    </div>
                  );
                }

                const hint =
                  sp.grade === "EVOLUTION"
                    ? "Lv.10 궁극 진화"
                    : sp.type === "NYAN_PRISM_CAT"
                    ? "미니게임 4종 올클리어"
                    : sp.grade === "COLLABORATOR"
                    ? "프리즘 캡슐 / 스페셜"
                    : `뽑기 · ${sp.dropRate}`;

                return (
                  <div key={sp.type} className="gc-dex-locked-card">
                    <div className="gc-dex-locked-head">
                      <span className="gc-dex-locked-num">#{cardNo}</span>
                      <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                    </div>
                    <div className="gc-dex-silhouette">
                      <CatAvatar type={sp.type} size={84} animated={false} />
                    </div>
                    <div className="gc-dex-locked-foot">
                      <div className="gc-dex-locked-title">
                        <Lock size={12} /> ???
                      </div>
                      <div className="gc-dex-locked-hint">{hint}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW B: ADOPTION PACKS (Bonbon Pack Modal + Holo Collectible Cards) */}
      {subView === "ADOPT" && (
        <CatGachaPanel
          user={user}
          onUserUpdated={onUserUpdated}
          onNotify={onNotify}
          onRequireAuth={onRequireAuth}
        />
      )}
    </div>
  );
}
