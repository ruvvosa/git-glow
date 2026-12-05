import React, { useEffect, useRef, useState } from "react";
import { Sparkles, GitCommit, ArrowRight } from "lucide-react";
import {
  CatSpecies,
  CatTier,
  TIER_LABELS,
  computeCatTier,
} from "../shared/cats";
import {
  BootstrapPayload,
  CatGuild,
  UserProfile,
  apiFetch,
} from "./types";
import { CatAvatar, TierBadge } from "./components/CatAvatar";
import { CatterySection } from "./components/CatterySection";
import { ReadmeStudioSection } from "./components/ReadmeStudioSection";
import { MarketGuildSection } from "./components/MarketGuildSection";
import { ArcadeRankQuizSection } from "./components/ArcadeRankQuizSection";

type PrimaryTab = "SANCTUARY" | "DEX" | "README" | "MARKET" | "COMMUNITY";

const STORAGE_KEY = "gitpet.activeUsername";
const LEGACY_STORAGE_KEY = "gitglow.activeUsername";

function CatCollectionDex({
  cats,
  ownedTypes,
  onGoAdopt,
}: {
  cats: CatSpecies[];
  ownedTypes: Set<string>;
  onGoAdopt: () => void;
}) {
  const [ownFilter, setOwnFilter] = useState<"ALL" | "OWNED" | "MISSING">(
    "ALL"
  );
  const [tierFilter, setTierFilter] = useState<"ALL" | CatTier>("ALL");

  const filtered = cats.filter((sp) => {
    const owned = ownedTypes.has(sp.type);
    if (ownFilter === "OWNED" && !owned) return false;
    if (ownFilter === "MISSING" && owned) return false;
    if (tierFilter !== "ALL") {
      if (computeCatTier(sp.dropRate, sp.grade) !== tierFilter) return false;
    }
    return true;
  });

  const progressPct =
    cats.length > 0 ? Math.round((ownedTypes.size / cats.length) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="gp-card">
        <div className="gp-section-head">
          <div>
            <h2 style={{ fontSize: 22 }}>
              18종 모찌 식빵냥 도감 ({ownedTypes.size}/{cats.length}종 수집)
            </h2>
            <p className="gp-section-sub">
              커밋 보상, 입양 캡슐, Lv.10 진화, OX 퀴즈 올클리어로 모든 식빵냥을 모아보세요.
            </p>
          </div>
          <span className="mention-chip">수집률 {progressPct}%</span>
        </div>

        <div className="gp-progress-track" style={{ marginBottom: 16 }}>
          <div
            className="gp-progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="gp-toolbar">
          <div className="gp-segmented">
            <button
              type="button"
              className={`gp-seg-btn ${ownFilter === "ALL" ? "active" : ""}`}
              style={{ padding: "6px 13px", fontSize: 12.5 }}
              onClick={() => setOwnFilter("ALL")}
            >
              전체 ({cats.length})
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${ownFilter === "OWNED" ? "active" : ""}`}
              style={{ padding: "6px 13px", fontSize: 12.5 }}
              onClick={() => setOwnFilter("OWNED")}
            >
              보유 중 ({ownedTypes.size})
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${ownFilter === "MISSING" ? "active" : ""}`}
              style={{ padding: "6px 13px", fontSize: 12.5 }}
              onClick={() => setOwnFilter("MISSING")}
            >
              미보유 ({cats.length - ownedTypes.size})
            </button>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(
              ["ALL", "EVOLUTION", "EX", "S_PLUS", "A_PLUS", "B_MINUS"] as const
            ).map((t) => (
              <button
                key={t}
                type="button"
                className={tierFilter === t ? "btn-coral" : "btn-outline"}
                style={{ padding: "6px 12px", fontSize: 12 }}
                onClick={() => setTierFilter(t)}
              >
                {t === "ALL" ? "전체 등급" : TIER_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cats-grid">
        {filtered.map((sp) => {
          const collected = ownedTypes.has(sp.type);
          return (
            <div
              key={sp.type}
              className={`gp-cat-card ${collected ? "" : "uncollected"}`}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: collected ? "var(--deep-rose)" : "var(--ink-muted)",
                  }}
                >
                  {collected ? "보유 중 ♥" : `확률 ${sp.dropRate}`}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  className="gp-avatar-stage"
                  style={{ opacity: collected ? 1 : 0.72 }}
                >
                  <CatAvatar type={sp.type} size={58} animated={collected} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 15.5 }}>
                    {sp.nameKo}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      color: "var(--ink-muted)",
                      fontWeight: 600,
                    }}
                  >
                    {sp.nameEn}
                  </div>
                </div>
              </div>

              <p
                style={{
                  fontSize: 12.5,
                  color: "var(--ink-secondary)",
                  lineHeight: 1.45,
                  flex: 1,
                }}
              >
                {sp.tagline}
              </p>

              {!collected && (
                <button
                  type="button"
                  className="btn-lilac"
                  style={{ width: "100%", padding: "7px 10px", fontSize: 12 }}
                  onClick={onGoAdopt}
                >
                  입양하러 가기 →
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function App() {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [usernameInput, setUsernameInput] = useState<string>("");
  const [activeTab, setActiveTab] = useState<PrimaryTab>("SANCTUARY");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [farmCacheBust, setFarmCacheBust] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? "" : cur));
    }, 3600);
  }

  async function loadBootstrap(savedUsername?: string) {
    const query = savedUsername
      ? `?username=${encodeURIComponent(savedUsername)}`
      : "";
    const data = await apiFetch<BootstrapPayload>(`/api/bootstrap${query}`);
    setBoot(data);
    if (data.user) {
      setUser(data.user);
      setUsernameInput(data.user.username);
    }
  }

  useEffect(() => {
    const saved =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEY) ||
      "";
    loadBootstrap(saved).catch(() => {});
  }, []);

  async function handleSync(
    e?: React.FormEvent,
    simulateCommitsDelta?: number
  ) {
    e?.preventDefault();
    const targetName = (usernameInput || user?.username || "octocat").trim();
    if (!targetName) return;
    setSyncing(true);
    try {
      const res = await apiFetch<{
        user: UserProfile;
        newlyAdoptedCats: Array<{ id: string }>;
        earnedPoints: number;
        source: string;
        statistics: BootstrapPayload["statistics"];
      }>("/api/users/sync", {
        method: "POST",
        body: JSON.stringify({
          username: targetName,
          simulateCommitsDelta,
        }),
      });
      localStorage.setItem(STORAGE_KEY, res.user.username);
      setUser(res.user);
      setUsernameInput(res.user.username);
      setFarmCacheBust((n) => n + 1);
      await loadBootstrap(res.user.username);

      if (res.newlyAdoptedCats.length > 0) {
        showToast(
          `@${res.user.username} · 식빵냥 ${res.newlyAdoptedCats.length}마리와 +${res.earnedPoints.toLocaleString()}P 지급 완료!`
        );
      } else {
        showToast(
          `@${res.user.username} 동기화 완료 (누적 ${res.user.contributions.toLocaleString()} 커밋)`
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "GitHub 동기화 실패");
    } finally {
      setSyncing(false);
    }
  }

  function handleUserUpdated(nextUser: UserProfile, toastMessage?: string) {
    setUser(nextUser);
    setFarmCacheBust((n) => n + 1);
    loadBootstrap(nextUser.username).catch(() => {});
    if (toastMessage) showToast(toastMessage);
  }

  function focusConnectInput() {
    setActiveTab("SANCTUARY");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => inputRef.current?.focus(), 200);
  }

  const ownedTypes = new Set(user?.cats.map((c) => c.type) ?? []);
  const visibleCount = user?.cats.filter((c) => c.visible).length ?? 0;
  const nextPetProgress = user ? user.contributions % 30 : 0;
  const nextPetPct = Math.round((nextPetProgress / 30) * 100);

  return (
    <div className="gp-outer">
      <div className="gp-shell">
        {/* ================= UNIFIED STICKY-STYLE TOP HEADER ================= */}
        <header className="gp-header">
          <button
            type="button"
            className="gp-brand"
            onClick={() => setActiveTab("SANCTUARY")}
          >
            <span className="gp-brand-mark">GP</span>
            <span className="gp-brand-name">
              Git<span>Pet</span>
            </span>
          </button>

          <nav className="gp-segmented" aria-label="주 메뉴">
            <button
              type="button"
              className={`gp-seg-btn ${activeTab === "SANCTUARY" ? "active" : ""}`}
              onClick={() => setActiveTab("SANCTUARY")}
            >
              홈 · 농장
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${activeTab === "DEX" ? "active" : ""}`}
              onClick={() => setActiveTab("DEX")}
            >
              고양이 도감
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${activeTab === "README" ? "active" : ""}`}
              onClick={() => setActiveTab("README")}
            >
              README 배지
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${activeTab === "MARKET" ? "active" : ""}`}
              onClick={() => setActiveTab("MARKET")}
            >
              상점 · 경매장
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${activeTab === "COMMUNITY" ? "active" : ""}`}
              onClick={() => setActiveTab("COMMUNITY")}
            >
              길드 · 랭킹
            </button>
          </nav>

          {user ? (
            <div className="gp-user-pill">
              <span className="gp-user-pill-meta">
                @{user.username} · <strong>{user.points.toLocaleString()}P</strong>
              </span>
              <button
                type="button"
                className="btn-coral"
                style={{ padding: "6px 13px", fontSize: 12 }}
                disabled={syncing}
                onClick={() => handleSync(undefined, 30)}
              >
                <GitCommit size={13} /> +30 커밋 부화
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-coral"
              onClick={focusConnectInput}
            >
              GitHub 연동하기
            </button>
          )}
        </header>

        {/* ================= IMMEDIATE ABOVE-THE-FOLD WORKSPACE ================= */}
        <main style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {activeTab === "SANCTUARY" && (
            <>
              {/* Clean Onboarding Hero (shown ONLY when no GitHub account is connected yet) */}
              {!user && (
                <section className="gp-onboarding-banner">
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <span className="mention-chip" style={{ width: "fit-content" }}>
                      커밋 30회마다 새로운 모찌 식빵냥 부화
                    </span>
                    <h1 style={{ fontSize: "clamp(26px, 3.4vw, 36px)" }}>
                      내 GitHub 커밋으로 키우는
                      <br />
                      손그림 모찌 식빵냥 놀이터
                    </h1>
                    <p style={{ fontSize: 14.5, color: "var(--ink-secondary)", maxWidth: 460 }}>
                      18종 식빵냥을 입양·합성해 진화시키고, 프로필 README에 움직이는 실시간 SVG 배지를 달아보세요.
                    </p>

                    <form
                      className="gp-sync-pill-form"
                      onSubmit={(e) => handleSync(e)}
                    >
                      <span style={{ fontWeight: 800, color: "var(--deep-rose)" }}>
                        @
                      </span>
                      <input
                        ref={inputRef}
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        placeholder="GitHub 아이디 입력 (예: octocat, ruvvosa)"
                      />
                      <button
                        type="submit"
                        className="btn-coral"
                        disabled={syncing}
                      >
                        {syncing ? "연동 중..." : "시작하기"}
                      </button>
                    </form>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn-lime"
                        disabled={syncing}
                        onClick={() => handleSync(undefined, 30)}
                      >
                        <GitCommit size={14} /> 커밋 +30 데모 바로 체험
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => setActiveTab("DEX")}
                      >
                        18종 도감 먼저 보기
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <CatAvatar type="CALICO_CAT" size={230} />
                  </div>
                </section>
              )}

              {/* Asymmetric 2-Column Sanctuary + Butler Status Split */}
              <section className="gp-sanctuary-split">
                {/* Left: Live Sanctuary SVG */}
                <div
                  className="gp-card tinted"
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div className="gp-section-head" style={{ marginBottom: 0 }}>
                    <div>
                      <h2 style={{ fontSize: 19 }}>내 식빵냥 놀이터</h2>
                      <p className="gp-section-sub">
                        산책 중인 고양이 {visibleCount}/30마리 · 커밋 30회마다 무료 부화
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: "7px 13px", fontSize: 12 }}
                      onClick={() => setActiveTab("README")}
                    >
                      README 배지 코드 복사 <ArrowRight size={13} />
                    </button>
                  </div>

                  <div
                    style={{
                      borderRadius: 16,
                      overflow: "hidden",
                      border: "1px solid var(--border-subtle)",
                      background: "#ffffff",
                    }}
                  >
                    <img
                      src={`/api/render/farm/${encodeURIComponent(
                        user?.username ?? "nyan-architect"
                      )}?v=${farmCacheBust}`}
                      alt="GitPet Cozy Cat Sanctuary"
                      style={{ width: "100%", height: "auto", display: "block" }}
                    />
                  </div>
                </div>

                {/* Right: Compact GitHub Sync & Progress Card */}
                <div
                  className="gp-card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 17, marginBottom: 10 }}>
                      GitHub 커밋 연동 상태
                    </h3>
                    <form
                      className="gp-sync-pill-form"
                      style={{ maxWidth: "100%" }}
                      onSubmit={(e) => handleSync(e)}
                    >
                      <span style={{ fontWeight: 800, color: "var(--deep-rose)" }}>
                        @
                      </span>
                      <input
                        ref={user ? inputRef : undefined}
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        placeholder="GitHub 아이디"
                      />
                      <button
                        type="submit"
                        className="btn-coral"
                        style={{ padding: "7px 14px", fontSize: 12.5 }}
                        disabled={syncing}
                      >
                        {syncing ? "연동..." : "동기화"}
                      </button>
                    </form>
                  </div>

                  <div className="gp-stat-pair">
                    <div className="gp-stat-box">
                      <div className="gp-stat-label">누적 커밋</div>
                      <div className="gp-stat-value">
                        {(user?.contributions ?? 0).toLocaleString()}회
                      </div>
                    </div>
                    <div className="gp-stat-box">
                      <div className="gp-stat-label">보유 포인트</div>
                      <div className="gp-stat-value">
                        {(user?.points ?? 0).toLocaleString()}P
                      </div>
                    </div>
                    <div className="gp-stat-box">
                      <div className="gp-stat-label">보유 식빵냥</div>
                      <div className="gp-stat-value">
                        {user?.cats.length ?? 0}마리
                      </div>
                    </div>
                    <div className="gp-stat-box">
                      <div className="gp-stat-label">도감 수집</div>
                      <div className="gp-stat-value">
                        {ownedTypes.size}/{boot?.catalog.cats.length ?? 18}종
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: "var(--bg-tint)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 14,
                      padding: "11px 13px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        fontWeight: 700,
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <span>다음 커밋 고양이 부화까지</span>
                      <strong style={{ color: "var(--deep-rose)" }}>
                        {30 - nextPetProgress}커밋 남음 ({nextPetProgress}/30)
                      </strong>
                    </div>
                    <div className="gp-progress-track">
                      <div
                        className="gp-progress-fill"
                        style={{ width: `${nextPetPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {boot && (
                <CatterySection
                  user={user}
                  catalogCats={boot.catalog.cats}
                  onUserUpdated={handleUserUpdated}
                  onRequireAuth={focusConnectInput}
                />
              )}
            </>
          )}

          {boot && activeTab === "DEX" && (
            <CatCollectionDex
              cats={boot.catalog.cats}
              ownedTypes={ownedTypes}
              onGoAdopt={() => setActiveTab("SANCTUARY")}
            />
          )}

          {boot && activeTab === "README" && (
            <ReadmeStudioSection
              user={user}
              backgrounds={boot.catalog.backgrounds}
              farmCacheBust={farmCacheBust}
            />
          )}

          {boot && activeTab === "MARKET" && (
            <MarketGuildSection
              mode="MARKET"
              user={user}
              catalogCats={boot.catalog.cats}
              backgrounds={boot.catalog.backgrounds}
              shopItems={boot.catalog.shopItems}
              initialAuctions={boot.auctions}
              guilds={boot.guilds}
              onUserUpdated={handleUserUpdated}
              onGuildsUpdated={(nextGuilds: CatGuild[]) =>
                setBoot((prev) =>
                  prev ? { ...prev, guilds: nextGuilds } : prev
                )
              }
              onRequireAuth={focusConnectInput}
            />
          )}

          {boot && activeTab === "COMMUNITY" && (
            <ArcadeRankQuizSection
              user={user}
              catalogCats={boot.catalog.cats}
              backgrounds={boot.catalog.backgrounds}
              shopItems={boot.catalog.shopItems}
              auctions={boot.auctions}
              guilds={boot.guilds}
              rankingsUser={boot.rankingsUser}
              rankingsGuild={boot.rankingsGuild}
              quizzes={boot.catalog.quizzes}
              onUserUpdated={handleUserUpdated}
              onGuildsUpdated={(nextGuilds: CatGuild[]) =>
                setBoot((prev) =>
                  prev ? { ...prev, guilds: nextGuilds } : prev
                )
              }
              onRequireAuth={focusConnectInput}
            />
          )}
        </main>

        {/* ================= CLEAN MINIMAL FOOTER ================= */}
        <footer className="gp-footer">
          <span>
            <strong style={{ color: "var(--ink-secondary)" }}>GitPet</strong> · 내 GitHub 커밋으로 키우는 손그림 모찌 식빵냥 & 실시간 README 배지
          </span>
          <span>
            연동 집사 {boot?.statistics.userCount ?? 0}명 · 활성 경매 {boot?.statistics.activeAuctions ?? 0}건
          </span>
        </footer>
      </div>

      {toast && (
        <div className="toast-banner">
          <Sparkles size={15} color="#FBB489" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
