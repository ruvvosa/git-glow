import React, { useState } from "react";
import {
  Sparkles,
  Heart,
  Flame,
  Eye,
  EyeOff,
  Check,
  GitCommit,
  Crown,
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
  farmCacheBust: number;
}

export function CatterySection({
  user,
  catalogCats,
  onUserUpdated,
  onRequireAuth,
  farmCacheBust,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [gachaDrops, setGachaDrops] = useState<
    Array<{ cat: OwnedCatView; tier: string; nameKo: string; dropRate: string }>
  >([]);
  const [mergeTargetId, setMergeTargetId] = useState<string>("");
  const [mergeMaterialIds, setMergeMaterialIds] = useState<string[]>([]);

  const ownedTypes = new Set(user?.cats.map((c) => c.type) ?? []);
  const visibleCount = user?.cats.filter((c) => c.visible).length ?? 0;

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
        `${count}회 뽑기 완료! ${res.gotchaResults
          .map((r) => r.nameKo)
          .join(", ")} 입양!`
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "뽑기 오류");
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
      onUserUpdated(res.user, "츄르 간식을 먹여 레벨이 +1 올랐습니다! 🐾");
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
      onUserUpdated(res.user, "농장 노출 배치를 변경했습니다.");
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
      onUserUpdated(
        res.user,
        `축하합니다! ${evolvedName}(EVO)으로 궁극 진화했습니다! ✨`
      );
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
      onUserUpdated(
        res.user,
        `합성 성공! +${res.gainedLevels} 레벨 상승 → Lv.${res.upgradedCat.level}`
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "합성 실패");
    } finally {
      setBusy(false);
    }
  }

  function toggleMaterial(id: string) {
    if (id === mergeTargetId) return;
    setMergeMaterialIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const nextPetProgress = user ? user.contributions % 30 : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Live Sanctuary Banner + Gacha Machine */}
      <div className="two-col-grid">
        <div className="pf-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <h2 style={{ fontSize: 26 }}>내 트와일라잇 고양이 농장</h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
                GitHub 커밋 30회마다 새 고양이가 찾아옵니다 · 농장 배치 {visibleCount}/30마리
              </p>
            </div>
            {user && (
              <span className="mention-chip">
                <GitCommit size={14} /> 다음 무료 고양이까지 {30 - nextPetProgress}커밋 ({nextPetProgress}/30)
              </span>
            )}
          </div>

          <div
            style={{
              borderRadius: 16,
              overflow: "hidden",
              border: "1px solid var(--color-sand-gray)",
              background: "#190922",
            }}
          >
            <img
              src={`/api/render/farm/${encodeURIComponent(
                user?.username ?? "nyan-architect"
              )}?v=${farmCacheBust}`}
              alt="Live Cat Sanctuary SVG"
              style={{ width: "100%", height: "auto", display: "block" }}
            />
          </div>
        </div>

        {/* Cat Gacha Capsule Box */}
        <div
          className="pf-card"
          style={{
            background: "linear-gradient(165deg, #ffffff 0%, #f3e8ff 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="mention-chip">고양이 전용 캡슐 뽑기</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-charcoal-stone)" }}>
                보유 포인트: {(user?.points ?? 0).toLocaleString()}P
              </span>
            </div>
            <h3 style={{ fontSize: 26, marginTop: 12 }}>
              별빛 캣타워에서 새 식구를 맞이하세요
            </h3>
            <p style={{ fontSize: 14, color: "var(--color-charcoal-stone)", marginTop: 6 }}>
              5연속 뽑기 시 <strong>A+ 희귀 코딩냥 이상이 최소 1마리 100% 확정</strong>으로 등장합니다.
              중복 고양이는 합성해 <strong>Lv.10 궁극 진화(EVO)</strong>에 도전해 보세요!
            </p>
          </div>

          {gachaDrops.length > 0 && (
            <div
              style={{
                background: "var(--color-paper-white)",
                border: "1px solid var(--color-pale-violet)",
                borderRadius: 12,
                padding: 12,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--color-deep-violet)", marginBottom: 8 }}>
                방금 입양한 고양이!
              </div>
              <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                {gachaDrops.map((item) => (
                  <div
                    key={item.cat.id}
                    style={{
                      minWidth: 96,
                      padding: 8,
                      borderRadius: 10,
                      background: "var(--color-parchment-cream)",
                      border: "1px solid var(--color-sand-gray)",
                      textAlign: "center",
                    }}
                  >
                    <CatAvatar type={item.cat.type} size={52} />
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                      {item.nameKo}
                    </div>
                    <TierBadge dropRate={item.dropRate} grade={item.cat.grade} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              className="btn-outline"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={() => handleGacha(1)}
            >
              <Sparkles size={16} /> 1회 뽑기 (500P)
            </button>
            <button
              className="btn-ink"
              style={{ flex: 1.3 }}
              disabled={busy}
              onClick={() => handleGacha(5)}
            >
              <Sparkles size={16} /> 5연속 뽑기 · A+ 확정 (2,200P)
            </button>
          </div>
        </div>
      </div>

      {/* Owned Cats Raising & Merge Lab */}
      <div className="pf-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ fontSize: 24 }}>보유 고양이 육성 & 합성 연구소</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
              츄르 간식(150P)이나 고양이 합성으로 <strong>Lv.10</strong>을 달성하면 <strong>셀레스티얼 사자냥 / 사이버 네온냥</strong>으로 진화할 수 있습니다.
            </p>
          </div>

          {user && user.cats.length >= 2 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "var(--color-linen-beige)",
                padding: "8px 12px",
                borderRadius: 12,
                border: "1px solid var(--color-sand-gray)",
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700 }}>합성 대상:</span>
              <select
                className="pf-select"
                style={{ padding: "6px 10px", fontSize: 13 }}
                value={mergeTargetId}
                onChange={(e) => {
                  setMergeTargetId(e.target.value);
                  setMergeMaterialIds((prev) =>
                    prev.filter((x) => x !== e.target.value)
                  );
                }}
              >
                <option value="">성장시킬 고양이 선택</option>
                {user.cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                  </option>
                ))}
              </select>
              <button
                className="btn-ink"
                style={{ padding: "7px 14px", fontSize: 13 }}
                disabled={busy || !mergeTargetId || mergeMaterialIds.length === 0}
                onClick={handleMerge}
              >
                <Flame size={14} /> 재료 {mergeMaterialIds.length}마리 합성하기
              </button>
            </div>
          )}
        </div>

        {!user ? (
          <div
            className="pf-card linen"
            style={{ textAlign: "center", padding: 36 }}
          >
            <p style={{ margin: "0 0 12px", fontSize: 15 }}>
              상단 입력창에 GitHub 아이디를 입력하면 내 커밋 수에 맞춰 고양이와 포인트가 즉시 지급됩니다!
            </p>
            <button className="btn-ink" onClick={onRequireAuth}>
              지금 GitHub 아이디 연결하기
            </button>
          </div>
        ) : (
          <div className="cats-grid">
            {user.cats.map((cat) => {
              const species = CAT_BY_TYPE[cat.type] ?? catalogCats[0];
              const isMergeTarget = mergeTargetId === cat.id;
              const isMaterial = mergeMaterialIds.includes(cat.id);
              const canEvolve = cat.level >= 10 && cat.grade !== "EVOLUTION";

              return (
                <div
                  key={cat.id}
                  style={{
                    background: isMergeTarget
                      ? "var(--color-lilac-mist)"
                      : isMaterial
                      ? "#fff5ee"
                      : "var(--color-parchment-cream)",
                    border: `1.5px solid ${
                      isMergeTarget
                        ? "var(--color-electric-violet)"
                        : isMaterial
                        ? "var(--color-tangerine)"
                        : "var(--color-sand-gray)"
                    }`,
                    borderRadius: 14,
                    padding: 15,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <TierBadge dropRate={cat.dropRate} grade={cat.grade} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--color-charcoal-stone)" }}>
                      Lv.{cat.level} {user.guildCatId === cat.id ? "· 🏰길드대표" : ""}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 68,
                        height: 68,
                        borderRadius: 12,
                        background: "#ffffff",
                        border: "1px solid var(--color-sand-gray)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CatAvatar type={cat.type} size={58} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>
                        {species.nameKo}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--color-slate-warm)" }}>
                        드롭률 {species.dropRate}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          marginTop: 3,
                          color: cat.visible
                            ? "var(--color-forest-green)"
                            : "var(--color-ash-gray)",
                          fontWeight: 600,
                        }}
                      >
                        {cat.visible ? "● 농장 산책 중" : "○ 인벤토리 휴식 중"}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto" }}>
                    <button
                      className="btn-outline"
                      style={{ flex: 1, padding: "6px 8px", fontSize: 12 }}
                      disabled={busy}
                      onClick={() => handleGroom(cat.id)}
                      title="150P를 사용해 레벨 +1"
                    >
                      <Heart size={13} /> 츄르 150P
                    </button>
                    <button
                      className="btn-outline"
                      style={{ padding: "6px 9px", fontSize: 12 }}
                      disabled={busy}
                      onClick={() => handleToggleVisible(cat.id)}
                      title="농장 노출 토글"
                    >
                      {cat.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    {mergeTargetId && !isMergeTarget && (
                      <button
                        className="btn-lilac"
                        style={{ padding: "6px 9px", fontSize: 12 }}
                        onClick={() => toggleMaterial(cat.id)}
                      >
                        {isMaterial ? <Check size={13} /> : "+재료"}
                      </button>
                    )}
                  </div>

                  {canEvolve && (
                    <button
                      className="btn-ink"
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        fontSize: 12.5,
                        background: "var(--color-deep-violet)",
                        borderColor: "var(--color-deep-violet)",
                      }}
                      disabled={busy}
                      onClick={() => handleEvolve(cat.id)}
                    >
                      <Crown size={14} /> Lv.10 궁극 진화하기!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Complete 18-Cat Encyclopedia */}
      <div className="pf-card">
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 24 }}>
            고양이 대도감 ({ownedTypes.size}/{catalogCats.length}종 수집)
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
            GitGlow의 모든 펫은 100% 고양이들로만 구성되어 있습니다.
          </p>
        </div>
        <div className="cats-grid">
          {catalogCats.map((sp) => {
            const collected = ownedTypes.has(sp.type);
            return (
              <div
                key={sp.type}
                style={{
                  borderRadius: 14,
                  padding: 14,
                  background: collected ? "#ffffff" : "var(--color-linen-beige)",
                  border: `1px solid ${
                    collected ? sp.accentHex : "var(--color-sand-gray)"
                  }`,
                  opacity: collected ? 1 : 0.84,
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 12,
                    background: `${sp.accentHex}22`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CatAvatar type={sp.type} size={50} animated={collected} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{sp.nameKo}</span>
                    <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                  </div>
                  <div style={{ fontSize: 12, color: "var(--color-slate-warm)", marginTop: 2 }}>
                    확률 {sp.dropRate} · {collected ? "수집 완료 ✓" : "미수집"}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "var(--color-charcoal-stone)",
                      marginTop: 4,
                      lineHeight: 1.35,
                    }}
                  >
                    {sp.tagline}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
