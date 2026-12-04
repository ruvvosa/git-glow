import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Sparkles,
  GitCommit,
  Code2,
  Cat,
  ShoppingBag,
  Gavel,
  Shield,
  Trophy,
} from "lucide-react";
import {
  BootstrapPayload,
  CatGuild,
  UserProfile,
  apiFetch,
} from "./types";
import { CatAvatar } from "./components/CatAvatar";
import { CatterySection } from "./components/CatterySection";
import { ReadmeStudioSection } from "./components/ReadmeStudioSection";
import { MarketGuildSection } from "./components/MarketGuildSection";
import { ArcadeRankQuizSection } from "./components/ArcadeRankQuizSection";

type WorkspaceTab =
  | "CATTERY"
  | "README"
  | "SHOP"
  | "AUCTION"
  | "GUILD"
  | "ARCADE";

const STORAGE_KEY = "gitglow.activeUsername";

export function App() {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [usernameInput, setUsernameInput] = useState<string>("");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("CATTERY");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [winnerIdx, setWinnerIdx] = useState(0);
  const [farmCacheBust, setFarmCacheBust] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? "" : cur));
    }, 3800);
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
    const saved = localStorage.getItem(STORAGE_KEY) || "";
    loadBootstrap(saved).catch(() => {});
  }, []);

  // Rotate last week winners banner
  useEffect(() => {
    const winners = boot?.rankingsUser.lastWeekWinners ?? [];
    if (winners.length <= 1) return;
    const id = setInterval(() => {
      setWinnerIdx((i) => (i + 1) % winners.length);
    }, 3500);
    return () => clearInterval(id);
  }, [boot]);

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
          `@${res.user.username} 동기화 완료! 새 고양이 ${res.newlyAdoptedCats.length}마리 입양 & +${res.earnedPoints.toLocaleString()}P 적립!`
        );
      } else {
        showToast(
          `@${res.user.username} 동기화 완료! (총 ${res.user.contributions.toLocaleString()} 커밋)`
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
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => inputRef.current?.focus(), 250);
  }

  const winners = boot?.rankingsUser.lastWeekWinners ?? [];
  const currentWinner = winners[winnerIdx];

  return (
    <div>
      {/* ================= TWILIGHT CLOUD HERO (PASSIONFROOT STYLE) ================= */}
      <header className="twilight-hero">
        <div className="twilight-stars" />
        <div className="hero-clouds" />

        {/* Last Week Winner Ticker */}
        {currentWinner && (
          <div className="winner-ticker">
            <Sparkles size={13} color="#ffe747" />
            <span>
              지난주 <strong>{currentWinner.rank}위 {currentWinner.rankType}</strong>{" "}
              <strong>{currentWinner.name}</strong> — 주간 보상{" "}
              <strong style={{ color: "#ffe747" }}>
                +{currentWinner.prize.toLocaleString()}P
              </strong>{" "}
              획득!
            </span>
          </div>
        )}

        {/* Dual Floating Glassmorphic Navbars */}
        <nav className="hero-nav-row">
          <div className="glass-nav-pill">
            <span className="brand-wordmark">
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: "#b26bf5",
                  display: "inline-block",
                }}
              />
              gitglow
            </span>
            <button
              className={`nav-tab-btn ${activeTab === "CATTERY" ? "active" : ""}`}
              onClick={() => setActiveTab("CATTERY")}
            >
              고양이 농장
            </button>
            <button
              className={`nav-tab-btn ${activeTab === "README" ? "active" : ""}`}
              onClick={() => setActiveTab("README")}
            >
              README 배지
            </button>
            <button
              className={`nav-tab-btn ${activeTab === "SHOP" ? "active" : ""}`}
              onClick={() => setActiveTab("SHOP")}
            >
              상점
            </button>
            <button
              className={`nav-tab-btn ${activeTab === "AUCTION" ? "active" : ""}`}
              onClick={() => setActiveTab("AUCTION")}
            >
              경매장
            </button>
            <button
              className={`nav-tab-btn ${activeTab === "GUILD" ? "active" : ""}`}
              onClick={() => setActiveTab("GUILD")}
            >
              길드
            </button>
            <button
              className={`nav-tab-btn ${activeTab === "ARCADE" ? "active" : ""}`}
              onClick={() => setActiveTab("ARCADE")}
            >
              랭킹·퀴즈
            </button>
          </div>

          <div className="glass-nav-pill">
            {user ? (
              <>
                <span
                  style={{
                    fontSize: 13,
                    color: "#dab2ff",
                    padding: "0 8px",
                    fontWeight: 600,
                  }}
                >
                  @{user.username} · {user.points.toLocaleString()}P
                </span>
                <button
                  className="nav-tab-btn active"
                  onClick={() => handleSync(undefined, 30)}
                  disabled={syncing}
                >
                  커밋 +30 테스트 →
                </button>
              </>
            ) : (
              <button
                className="nav-tab-btn active"
                onClick={focusConnectInput}
              >
                고양이 입양하기 →
              </button>
            )}
          </div>
        </nav>

        {/* Editorial Serif Headline & Floating Tilted Cards */}
        <div className="hero-inner">
          <h1 className="hero-title">
            깃허브 커밋마다 피어나는
            <br />
            트와일라잇 고양이 서재
          </h1>
          <p className="hero-subtitle">
            30커밋마다 새로운 픽셀 고양이가 찾아옵니다. 나만의 고양이를 합성·진화시키고,
            움직이는 README SVG 배지와 유저 경매장·길드를 즐겨 보세요.
          </p>

          {/* 3 Tilted Paper-White Product Cards */}
          <div className="floating-cards-deck">
            <div className="floating-stat-card">
              <div style={{ fontSize: 12, color: "var(--color-slate-warm)", fontWeight: 600 }}>
                입양된 총 고양이
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 700 }}>
                  {(boot?.statistics.totalAdoptedCats ?? 15).toLocaleString()}+
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--color-forest-green)",
                    background: "var(--color-mint-wash)",
                    padding: "2px 7px",
                    borderRadius: 999,
                  }}
                >
                  +100% 냥이들
                </span>
              </div>
            </div>

            <div className="floating-stat-card">
              <div style={{ fontSize: 12, color: "var(--color-slate-warm)", fontWeight: 600 }}>
                커밋 → 고양이 성장 곡선
              </div>
              <svg
                width="100%"
                height="44"
                viewBox="0 0 180 44"
                fill="none"
                style={{ marginTop: 4 }}
              >
                <defs>
                  <linearGradient id="mintArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#58df8c" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#dcfce7" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 38 L42 31 L84 24 L128 15 L176 5 L176 42 L4 42 Z"
                  fill="url(#mintArea)"
                />
                <path
                  d="M4 38 L42 31 L84 24 L128 15 L176 5"
                  stroke="#00a63e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="floating-stat-card">
              <div style={{ fontSize: 12, color: "var(--color-slate-warm)", fontWeight: 600 }}>
                경매장 & 도감 품종
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 34, marginTop: 6 }}>
                <div style={{ width: 14, height: 32, borderRadius: 4, background: "#ee5968" }} />
                <div style={{ width: 14, height: 26, borderRadius: 4, background: "#ff9147" }} />
                <div style={{ width: 14, height: 22, borderRadius: 4, background: "#b26bf5" }} />
                <div style={{ width: 14, height: 17, borderRadius: 4, background: "#4ad5e8" }} />
                <div style={{ width: 14, height: 13, borderRadius: 4, background: "#58df8c" }} />
                <span style={{ fontSize: 12, fontWeight: 700, marginLeft: 4 }}>
                  {boot?.statistics.speciesCount ?? 18}종 고양이
                </span>
              </div>
            </div>
          </div>

          {/* Lavender-Glow GitHub Sync Prompt Card */}
          <form className="sync-prompt-box" onSubmit={(e) => handleSync(e)}>
            <div className="sync-input-row">
              <span className="mention-chip">
                @{usernameInput || user?.username || "github-id"}
              </span>
              <input
                ref={inputRef}
                className="sync-input"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="GitHub 아이디를 입력하면 실제 커밋을 조회해 고양이를 분양합니다..."
              />
              <button
                type="submit"
                className="circle-send-btn"
                disabled={syncing}
                title="GitHub 동기화 및 고양이 입양"
              >
                <ArrowUp size={18} />
              </button>
            </div>
          </form>

          {/* 3 Quick Action Pills Beneath Prompt */}
          <div className="hero-quick-chips">
            <button
              type="button"
              className="quick-chip"
              disabled={syncing}
              onClick={() => handleSync(undefined, 30)}
            >
              <GitCommit size={14} /> 커밋 +30 즉시 적립 (새 고양이 부화)
            </button>
            <button
              type="button"
              className="quick-chip"
              onClick={() => setActiveTab("README")}
            >
              <Code2 size={14} /> README 움직이는 배지 만들기
            </button>
            <button
              type="button"
              className="quick-chip lilac"
              onClick={() => setActiveTab("AUCTION")}
            >
              <Sparkles size={14} /> 희귀 고양이 경매장 구경하기
            </button>
          </div>
        </div>

        {/* Peeking Sprout-Cat Mascot in Bottom-Right Clouds */}
        <div className="peeking-mascot" aria-hidden="true">
          <div style={{ position: "relative" }}>
            <svg
              width="44"
              height="28"
              viewBox="0 0 44 28"
              style={{ position: "absolute", top: -10, left: 42, zIndex: 2 }}
            >
              <ellipse
                cx="15"
                cy="16"
                rx="10"
                ry="6"
                transform="rotate(-28 15 16)"
                fill="#58df8c"
              />
              <ellipse
                cx="29"
                cy="16"
                rx="10"
                ry="6"
                transform="rotate(28 29 16)"
                fill="#00a63e"
              />
            </svg>
            <CatAvatar type="SAKURA_MUNCHKIN" size={132} />
          </div>
        </div>
      </header>

      {/* ================= WARM PARCHMENT WORKSPACE ================= */}
      <main className="main-container">
        <div className="workspace-tabs">
          <button
            className={`workspace-tab ${activeTab === "CATTERY" ? "active" : ""}`}
            onClick={() => setActiveTab("CATTERY")}
          >
            <Cat size={16} /> 농장 · 뽑기 · 육성 ({user?.cats.length ?? 0})
          </button>
          <button
            className={`workspace-tab ${activeTab === "README" ? "active" : ""}`}
            onClick={() => setActiveTab("README")}
          >
            <Code2 size={16} /> README SVG 배지 (Line / Farm)
          </button>
          <button
            className={`workspace-tab ${activeTab === "SHOP" ? "active" : ""}`}
            onClick={() => setActiveTab("SHOP")}
          >
            <ShoppingBag size={16} /> 포인트 상점
          </button>
          <button
            className={`workspace-tab ${activeTab === "AUCTION" ? "active" : ""}`}
            onClick={() => setActiveTab("AUCTION")}
          >
            <Gavel size={16} /> 유저 경매장 ({boot?.statistics.activeAuctions ?? 0})
          </button>
          <button
            className={`workspace-tab ${activeTab === "GUILD" ? "active" : ""}`}
            onClick={() => setActiveTab("GUILD")}
          >
            <Shield size={16} /> 고양이 길드 ({boot?.guilds.length ?? 0})
          </button>
          <button
            className={`workspace-tab ${activeTab === "ARCADE" ? "active" : ""}`}
            onClick={() => setActiveTab("ARCADE")}
          >
            <Trophy size={16} /> 아케이드 랭킹 & OX 퀴즈
          </button>
        </div>

        {boot && activeTab === "CATTERY" && (
          <CatterySection
            user={user}
            catalogCats={boot.catalog.cats}
            onUserUpdated={handleUserUpdated}
            onRequireAuth={focusConnectInput}
            farmCacheBust={farmCacheBust}
          />
        )}

        {boot && activeTab === "README" && (
          <ReadmeStudioSection
            user={user}
            backgrounds={boot.catalog.backgrounds}
            farmCacheBust={farmCacheBust}
          />
        )}

        {boot &&
          (activeTab === "SHOP" ||
            activeTab === "AUCTION" ||
            activeTab === "GUILD") && (
            <MarketGuildSection
              subTab={activeTab}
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

        {boot && activeTab === "ARCADE" && (
          <ArcadeRankQuizSection
            user={user}
            rankingsUser={boot.rankingsUser}
            rankingsGuild={boot.rankingsGuild}
            quizzes={boot.catalog.quizzes}
            onUserUpdated={handleUserUpdated}
            onRequireAuth={focusConnectInput}
          />
        )}
      </main>

      {toast && (
        <div className="toast-banner">
          <Sparkles size={16} color="#ffe747" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
