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

const POP_CARD_COLORS = [
  { bg: "#FF878B", title: "#FFFFFF" },
  { bg: "#FBB489", title: "#3A2326" },
  { bg: "#C45259", title: "#FFBFC0" },
  { bg: "#FFBFC0", title: "#3A2326" },
];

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
        `${count}회 입양 성공! ${res.gotchaResults
          .map((r) => r.nameKo)
          .join(", ")} 환영해요 ♥`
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
      onUserUpdated(res.user, "냠냠! 츄르를 먹고 레벨이 +1 올랐어요! 🐾");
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
      onUserUpdated(res.user, "농장 산책 배치를 바꿨어요!");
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
        `와아!! ${evolvedName}(EVO)으로 반짝반짝 진화했어요! ✨`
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
        `합성 대성공! +${res.gainedLevels} 레벨 업 → Lv.${res.upgradedCat.level}`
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
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* 1. Live Cozy Cat Sanctuary SVG */}
      <div className="pf-card">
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
          <div>
            <h2 style={{ fontSize: 28 }}>내 말랑말랑 고양이 놀이터</h2>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              커밋 30번마다 새 아기 고양이가 놀러 와요 · 현재 산책 중 {visibleCount}/30마리
            </p>
          </div>
          {user && (
            <span className="mention-chip">
              <GitCommit size={14} /> 다음 무료 냥이까지 {30 - nextPetProgress}커밋 ({nextPetProgress}/30)
            </span>
          )}
        </div>

        <div
          style={{
            borderRadius: 24,
            overflow: "hidden",
            boxShadow: "0 14px 30px rgba(255, 118, 77, 0.12)",
          }}
        >
          <img
            src={`/api/render/farm/${encodeURIComponent(
              user?.username ?? "nyan-architect"
            )}?v=${farmCacheBust}`}
            alt="Live Cozy Cat Sanctuary SVG"
            style={{ width: "100%", height: "auto", display: "block" }}
          />
        </div>
      </div>

      {/* 2. 3-Pack Adoption Cards (Vetcare Regular / Exclusive / Premium Pack Style!) */}
      <div>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <span className="eyebrow-tag">🎁 ADOPTION PACKS</span>
          <h2 style={{ fontSize: 30 }}>새 아기 고양이 입양 센터</h2>
          <p style={{ margin: "4px 0 0", color: "var(--muted-cocoa)", fontWeight: 600 }}>
            내 보유 포인트:{" "}
            <strong style={{ color: "var(--coral-main)" }}>
              {(user?.points ?? 0).toLocaleString()}P
            </strong>
          </p>
        </div>

        <div className="packs-3-grid">
          <div className="pack-card">
            <span className="mention-chip">Starter Pack</span>
            <h3 style={{ fontSize: 24 }}>데일리 1회 입양</h3>
            <CatAvatar type="CHEESE_CAT" size={84} />
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              일상냥(B-)부터 우주냥(S+)까지 두근두근 1마리 랜덤 입양!
            </p>
            <div className="pack-price" style={{ fontSize: 26, fontWeight: 900, color: "var(--coral-main)" }}>
              500P
            </div>
            <button
              className="btn-coral"
              style={{ width: "100%" }}
              disabled={busy}
              onClick={() => handleGacha(1)}
            >
              1회 입양하기
            </button>
          </div>

          <div className="pack-card exclusive">
            <span
              style={{
                background: "rgba(255,255,255,0.24)",
                padding: "4px 14px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              ★ BEST 인기 패키지 ★
            </span>
            <h3 style={{ fontSize: 28 }}>스페셜 5연속 팩</h3>
            <CatAvatar type="SAKURA_MUNCHKIN" size={96} />
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, opacity: 0.95 }}>
              300P 할인 혜택 + <strong>A+ 희귀 코딩냥 이상 최소 1마리 100% 확정!</strong>
            </p>
            <div className="pack-price" style={{ fontSize: 30, fontWeight: 900 }}>
              2,200P
            </div>
            <button
              className="pack-white-btn"
              disabled={busy}
              onClick={() => handleGacha(5)}
            >
              <Sparkles size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />
              5연속 입양하기
            </button>
          </div>

          <div className="pack-card">
            <span className="mention-chip">Premium Capsule</span>
            <h3 style={{ fontSize: 24 }}>프리즘 희귀 확정팩</h3>
            <CatAvatar type="NEBULA_SPACE_CAT" size={84} />
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              Lv.3 상태의 A+, S+, 또는 EX 전설 고양이가 100% 바로 뛰어나와요!
            </p>
            <div className="pack-price" style={{ fontSize: 26, fontWeight: 900, color: "var(--coral-main)" }}>
              1,500P
            </div>
            <button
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
          <div
            className="pf-card linen"
            style={{ marginTop: 18, textAlign: "center" }}
          >
            <div style={{ fontSize: 14, fontWeight: 900, color: "var(--coral-main)", marginBottom: 10 }}>
              🎉 방금 새로 가족이 된 아기 고양이들!
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              {gachaDrops.map((item) => (
                <div
                  key={item.cat.id}
                  style={{
                    width: 125,
                    padding: 12,
                    borderRadius: 22,
                    background: "#ffffff",
                    boxShadow: "0 8px 20px rgba(255, 114, 76, 0.12)",
                  }}
                >
                  <CatAvatar type={item.cat.type} size={68} />
                  <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>
                    {item.nameKo}
                  </div>
                  <TierBadge dropRate={item.dropRate} grade={item.cat.grade} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. My Cats Care & Merge Lab */}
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
            <h2 style={{ fontSize: 26 }}>내 냥이 돌보기 & 합성 유치원</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              츄르(150P)나 중복 냥이 합성으로 <strong>Lv.10</strong>이 되면{" "}
              <strong>셀레스티얼 사자냥 / 사이버 네온냥</strong>으로 진화해요!
            </p>
          </div>

          {user && user.cats.length >= 2 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "var(--bg-blush-section)",
                padding: "8px 14px",
                borderRadius: 999,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: "var(--coral-main)" }}>
                합성 주인공:
              </span>
              <select
                className="pf-select"
                style={{ padding: "6px 12px", fontSize: 13 }}
                value={mergeTargetId}
                onChange={(e) => {
                  setMergeTargetId(e.target.value);
                  setMergeMaterialIds((prev) =>
                    prev.filter((x) => x !== e.target.value)
                  );
                }}
              >
                <option value="">레벨업할 고양이 선택</option>
                {user.cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                  </option>
                ))}
              </select>
              <button
                className="btn-coral"
                style={{ padding: "7px 15px", fontSize: 13 }}
                disabled={busy || !mergeTargetId || mergeMaterialIds.length === 0}
                onClick={handleMerge}
              >
                <Flame size={14} /> 재료 {mergeMaterialIds.length}마리 합체!
              </button>
            </div>
          )}
        </div>

        {!user ? (
          <div
            className="pf-card linen"
            style={{ textAlign: "center", padding: 36 }}
          >
            <p style={{ margin: "0 0 14px", fontSize: 15.5, fontWeight: 700 }}>
              위쪽 입력창에 GitHub 아이디를 적으면 내 커밋 수만큼 아기 고양이들과 환영 포인트가 바로 선물돼요!
            </p>
            <button className="btn-coral" onClick={onRequireAuth}>
              내 GitHub 아이디 연결하기 ♥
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
                      ? "#FFF0EE"
                      : isMaterial
                      ? "#FFF4EA"
                      : "#FFF9F7",
                    border: `2.5px solid ${
                      isMergeTarget
                        ? "#C45259"
                        : isMaterial
                        ? "#FBB489"
                        : "#F7D8D0"
                    }`,
                    borderRadius: 24,
                    padding: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <TierBadge dropRate={cat.dropRate} grade={cat.grade} />
                    <span style={{ fontSize: 12.5, fontWeight: 900, color: "var(--coral-main)" }}>
                      Lv.{cat.level} {user.guildCatId === cat.id ? "· 🏰길드대표" : ""}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 22,
                        background: "#ffffff",
                        boxShadow: "0 8px 18px rgba(255, 118, 77, 0.1)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CatAvatar type={cat.type} size={66} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 900, fontSize: 15.5 }}>
                        {species.nameKo}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted-cocoa)", fontWeight: 700 }}>
                        확률 {species.dropRate}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          marginTop: 3,
                          color: cat.visible ? "#66b818" : "#9aa0b8",
                          fontWeight: 800,
                        }}
                      >
                        {cat.visible ? "● 놀이터 산책 중" : "○ 낮잠 자는 중"}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto" }}>
                    <button
                      className="btn-lilac"
                      style={{ flex: 1, padding: "7px 10px", fontSize: 12.5 }}
                      disabled={busy}
                      onClick={() => handleGroom(cat.id)}
                    >
                      <Heart size={13} fill="#C45259" color="#C45259" /> 츄르 150P
                    </button>
                    <button
                      className="btn-outline"
                      style={{ padding: "7px 10px", fontSize: 12 }}
                      disabled={busy}
                      onClick={() => handleToggleVisible(cat.id)}
                      title="놀이터 산책 토글"
                    >
                      {cat.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                    {mergeTargetId && !isMergeTarget && (
                      <button
                        className="btn-lime"
                        style={{ padding: "6px 11px", fontSize: 12 }}
                        onClick={() => toggleMaterial(cat.id)}
                      >
                        {isMaterial ? <Check size={13} /> : "+재료"}
                      </button>
                    )}
                  </div>

                  {canEvolve && (
                    <button
                      className="btn-coral"
                      style={{ width: "100%", padding: "8px 12px", fontSize: 13 }}
                      disabled={busy}
                      onClick={() => handleEvolve(cat.id)}
                    >
                      <Crown size={14} /> Lv.10 반짝 진화하기!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Pop-Color 18-Cat Mini Dex */}
      <div className="pf-card">
        <div style={{ marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 26 }}>
              18종 말랑 고양이 전체 도감 ({ownedTypes.size}/{catalogCats.length}종 수집)
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              모은 고양이는 쨍한 팝컬러 카드로 반짝거려요!
            </p>
          </div>
        </div>

        <div className="cats-grid">
          {catalogCats.map((sp, i) => {
            const collected = ownedTypes.has(sp.type);
            const pop = POP_CARD_COLORS[i % POP_CARD_COLORS.length];

            return (
              <div
                key={sp.type}
                style={{
                  borderRadius: 24,
                  padding: 16,
                  background: collected ? pop.bg : "#fff5ef",
                  color: collected ? "#ffffff" : "var(--navy-title)",
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  boxShadow: collected
                    ? "0 12px 24px rgba(31,39,86,0.14)"
                    : "none",
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: "50%",
                    background: collected
                      ? "rgba(255,255,255,0.24)"
                      : "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CatAvatar type={sp.type} size={58} animated={collected} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: "var(--font-pop-en)",
                      fontSize: 16,
                      color: collected ? pop.title : "var(--coral-main)",
                      lineHeight: 1.1,
                    }}
                  >
                    {sp.nameKo}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                    <span style={{ fontSize: 11.5, fontWeight: 800, opacity: 0.9 }}>
                      {sp.dropRate}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      marginTop: 5,
                      opacity: 0.9,
                      lineHeight: 1.35,
                      fontWeight: 600,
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
