import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  GitCommit,
  Code2,
  Heart,
  ShoppingBag,
  Gavel,
  Shield,
  Trophy,
} from "lucide-react";
import { CatSpecies } from "../shared/cats";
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

type WorkspaceTab =
  | "CATTERY"
  | "SHOWCASE"
  | "README"
  | "SHOP"
  | "AUCTION"
  | "GUILD"
  | "ARCADE";

const STORAGE_KEY = "gitglow.activeUsername";

const POP_BIO_EN: Record<string, { kickerEn: string; descEn: string }> = {
  CHEESE_CAT: {
    kickerEn: "Sunny Commit Napper",
    descEn:
      "Loves curling up on warm laptops right after git push! Pure golden tabby energy that melts away merge stress.",
  },
  SAKURA_MUNCHKIN: {
    kickerEn: "Everyone's Healing Buddy",
    descEn:
      "Tiny legs, giant heart! Scatters pink spring petals across your repository every time tests turn green.",
  },
  NEBULA_SPACE_CAT: {
    kickerEn: "Cosmic Starlight Explorer",
    descEn:
      "Thanks to its bubble space helmet, Nebula teleports across infinite branches! Small paws, galactic ambition.",
  },
  RUSSIAN_BLUE_TS: {
    kickerEn: "Strict Type Guardian",
    descEn:
      "Spots an unexpected 'any' from three files away and gently pats your keyboard until types compile cleanly!",
  },
  NYAN_PRISM_CAT: {
    kickerEn: "Aurora Legend Mascot",
    descEn:
      "Born from a 100% quiz streak! Leaves a shimmering rainbow ribbon across every GitHub README it visits.",
  },
  CELESTIAL_LION_CAT: {
    kickerEn: "Ultimate Lv.10 Sun King",
    descEn:
      "Awakened at Level 10 with a fluffy tangerine-coral mane! Radiates warm sunshine over your entire cat sanctuary.",
  },
};

function PopCharacterShowcase({
  cats,
  ownedTypes,
  onGoAdopt,
}: {
  cats: CatSpecies[];
  ownedTypes: Set<string>;
  onGoAdopt: () => void;
}) {
  const featuredTypes = [
    "SAKURA_MUNCHKIN",
    "RUSSIAN_BLUE_TS",
    "NEBULA_SPACE_CAT",
    "CHEESE_CAT",
    "NYAN_PRISM_CAT",
    "CELESTIAL_LION_CAT",
  ];
  const featured = featuredTypes
    .map((t) => cats.find((c) => c.type === t))
    .filter((c): c is CatSpecies => Boolean(c));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      <div style={{ textAlign: "center", marginBottom: 4 }}>
        <span className="eyebrow-tag">✨ POP CHARACTER CLUB</span>
        <h2 style={{ fontSize: 34 }}>귀염 뽀짝 시그니처 식빵냥 쇼케이스</h2>
        <p style={{ margin: "6px 0 0", color: "var(--muted-cocoa)", fontWeight: 600 }}>
          각기 다른 무늬를 가진 18종의 손그림 모찌 식빵 고양이들을 만나보세요!
        </p>
      </div>

      <div className="pop-showcase-stack">
        {featured.map((sp, idx) => {
          const themeIdx = idx % 4;
          const isReverse = idx % 2 === 1;
          const shortCode = sp.type
            .replace(/_CAT$/, "")
            .replace(/^SAKURA_/, "")
            .replace(/^RUSSIAN_BLUE_/, "BLUE ")
            .replace(/^CELESTIAL_/, "")
            .replace(/_/g, " ");
          const enMeta = POP_BIO_EN[sp.type] ?? {
            kickerEn: sp.nameEn,
            descEn: "Adorable cuddly coding companion waiting in your GitHub commits!",
          };
          const collected = ownedTypes.has(sp.type);

          const avatarCol = (
            <div className="pop-cat-pedestal">
              <CatAvatar type={sp.type} size={146} />
            </div>
          );

          const textCol = (
            <div>
              <div className="pop-kicker">
                {sp.nameKo} &nbsp;|&nbsp; {enMeta.kickerEn}
              </div>
              <div className="pop-display-name">{shortCode}</div>
              <p
                style={{
                  margin: "0 0 10px",
                  fontSize: 15,
                  fontWeight: 700,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.95)",
                }}
              >
                {sp.tagline}
                <br />
                커밋과 츄르만 있다면 언제든 골골송을 불러주는 최고의 단짝 냥이예요!
              </p>
              <p
                style={{
                  margin: "0 0 16px",
                  fontSize: 13,
                  lineHeight: 1.55,
                  color: "rgba(255,255,255,0.82)",
                }}
              >
                {enMeta.descEn}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                <span
                  style={{
                    background: "rgba(255,255,255,0.22)",
                    padding: "4px 12px",
                    borderRadius: 999,
                    fontSize: 12.5,
                    fontWeight: 800,
                  }}
                >
                  드롭률 {sp.dropRate} · {collected ? "보유 중 ♥" : "입양 대기 중"}
                </span>
                {!collected && (
                  <button
                    onClick={onGoAdopt}
                    style={{
                      background: "#ffffff",
                      color: "#1f2756",
                      border: "none",
                      borderRadius: 999,
                      padding: "6px 15px",
                      fontSize: 12.5,
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    뽑으러 가기 →
                  </button>
                )}
              </div>
            </div>
          );

          return (
            <div
              key={sp.type}
              className={`pop-banner pop-theme-${themeIdx} ${
                isReverse ? "reverse" : ""
              }`}
            >
              {isReverse ? (
                <>
                  {textCol}
                  {avatarCol}
                </>
              ) : (
                <>
                  {avatarCol}
                  {textCol}
                </>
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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("CATTERY");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [farmCacheBust, setFarmCacheBust] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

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
          `야호! @${res.user.username} 님에게 아기 고양이 ${res.newlyAdoptedCats.length}마리와 +${res.earnedPoints.toLocaleString()}P가 도착했어요! 🐾`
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

  function selectTabAndScroll(tab: WorkspaceTab) {
    setActiveTab(tab);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const ownedTypes = new Set(user?.cats.map((c) => c.type) ?? []);

  return (
    <div className="page-outer-wrap">
      <div className="app-white-shell">
        {/* ================= TOP CUTE VETCARE NAVBAR ================= */}
        <header className="cute-navbar">
          <div
            className="cute-logo"
            onClick={() => setActiveTab("CATTERY")}
            role="button"
            tabIndex={0}
          >
            <span>🐾</span>
            <span>
              <span className="coral">Git</span>
              <span className="lime">glow</span>
            </span>
          </div>

          <nav className="cute-nav-links">
            <button
              className={`cute-nav-link ${activeTab === "CATTERY" ? "active" : ""}`}
              onClick={() => setActiveTab("CATTERY")}
            >
              농장·입양
            </button>
            <button
              className={`cute-nav-link ${activeTab === "SHOWCASE" ? "active" : ""}`}
              onClick={() => setActiveTab("SHOWCASE")}
            >
              캐릭터 소개
            </button>
            <button
              className={`cute-nav-link ${activeTab === "README" ? "active" : ""}`}
              onClick={() => setActiveTab("README")}
            >
              README 배지
            </button>
            <button
              className={`cute-nav-link ${activeTab === "SHOP" ? "active" : ""}`}
              onClick={() => setActiveTab("SHOP")}
            >
              상점
            </button>
            <button
              className={`cute-nav-link ${activeTab === "AUCTION" ? "active" : ""}`}
              onClick={() => setActiveTab("AUCTION")}
            >
              경매장
            </button>
            <button
              className={`cute-nav-link ${activeTab === "GUILD" ? "active" : ""}`}
              onClick={() => setActiveTab("GUILD")}
            >
              길드
            </button>
            <button
              className={`cute-nav-link ${activeTab === "ARCADE" ? "active" : ""}`}
              onClick={() => setActiveTab("ARCADE")}
            >
              랭킹·퀴즈
            </button>
          </nav>

          <div>
            {user ? (
              <button
                className="btn-coral"
                style={{ whiteSpace: "nowrap", padding: "9px 18px", fontSize: 13.5 }}
                onClick={() => handleSync(undefined, 30)}
                disabled={syncing}
              >
                @{user.username} · {user.points.toLocaleString()}P
              </button>
            ) : (
              <button
                className="btn-coral"
                style={{ whiteSpace: "nowrap", padding: "9px 18px", fontSize: 13.5 }}
                onClick={focusConnectInput}
              >
                내 냥이 입양하기 ♥
              </button>
            )}
          </div>
        </header>

        {/* ================= HERO SECTION (3D CLAY KITTEN) ================= */}
        <section className="cute-hero-grid">
          <div>
            <div className="eyebrow-tag">
              <Heart size={14} fill="#ff6b4a" /> 커밋 30번마다 말랑한 식빵냥이가 뿅!
            </div>
            <h1 className="cute-hero-title">
              내 깃허브 커밋으로 굽는
              <br />
              말랑모찌 식빵냥이 도감!
            </h1>
            <p className="cute-hero-desc">
              딱딱한 잔디 대신 뚱하고 귀여운 18종 손그림 모찌 식빵 고양이들을 입양해 보세요.
              츄르를 먹여 진화시키고, 내 GitHub README에 아장아장 움직이는 배지도 붙일 수 있어요!
            </p>

            <form className="cute-sync-bar" onSubmit={(e) => handleSync(e)}>
              <span style={{ fontWeight: 900, color: "var(--coral-main)" }}>@</span>
              <input
                ref={inputRef}
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="GitHub 아이디 입력 (예: octocat, ruvvosa)"
              />
              <button type="submit" className="btn-coral" disabled={syncing}>
                {syncing ? "연결 중..." : "연동하기"}
              </button>
            </form>

            <div className="hero-pill-actions">
              <button
                type="button"
                className="btn-lime"
                disabled={syncing}
                onClick={() => handleSync(undefined, 30)}
              >
                <GitCommit size={16} /> 커밋 +30 테스트 (고양이 부화!)
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => selectTabAndScroll("SHOWCASE")}
              >
                <Sparkles size={15} color="#ff6b4a" /> 냥이 캐릭터 구경하기
              </button>
            </div>
          </div>

          <div className="hero-mascot-stage">
            <div className="hero-peach-halo" />
            <div
              style={{
                position: "relative",
                zIndex: 2,
                background: "#fffaf6",
                border: "2.5px solid #2b2523",
                borderRadius: 34,
                padding: "26px 28px 22px",
                boxShadow: "0 18px 0 #ffd8c4, 0 28px 44px rgba(255, 114, 76, 0.14)",
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "12px 18px",
                alignItems: "center",
                justifyItems: "center",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <CatAvatar type="ODD_EYE_WHITE" size={126} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#6e625c" }}>
                  순백 식빵냥
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <CatAvatar type="CALICO_CAT" size={126} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#6e625c" }}>
                  삼색 식빵냥
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <CatAvatar type="CHEESE_CAT" size={126} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#6e625c" }}>
                  치즈 태비냥
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <CatAvatar type="BLACK_WITCH_CAT" size={126} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#6e625c" }}>
                  깜장 금안냥
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= "WHAT WE DO" 4-CARD BLUSH STRIP ================= */}
        <section className="blush-feature-box" ref={workspaceRef}>
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--coral-main)" }}>
            Care For Your GitHub Cats
          </div>
          <h2 style={{ fontSize: 32, marginTop: 4 }}>무엇을 할 수 있나요?</h2>

          <div className="feature-4-grid">
            <button
              type="button"
              className={`vet-feature-card ${
                activeTab === "CATTERY" ? "featured" : ""
              }`}
              onClick={() => setActiveTab("CATTERY")}
            >
              <div
                className="bubble-icon"
                style={{
                  background:
                    activeTab === "CATTERY"
                      ? "rgba(255,255,255,0.28)"
                      : "linear-gradient(180deg, #74C8FF 0%, #3DA0FF 100%)",
                  color: "#ffffff",
                }}
              >
                🐾
              </div>
              <h3 style={{ fontSize: 19 }}>고양이 농장 & 육성</h3>
              <p style={{ margin: 0, fontSize: 13, opacity: 0.86 }}>
                뽑기·츄르·합성으로 Lv.10 궁극 진화까지 키워보세요
              </p>
            </button>

            <button
              type="button"
              className={`vet-feature-card ${
                activeTab === "SHOWCASE" ? "featured" : ""
              }`}
              onClick={() => setActiveTab("SHOWCASE")}
            >
              <div
                className="bubble-icon"
                style={{
                  background:
                    activeTab === "SHOWCASE"
                      ? "rgba(255,255,255,0.28)"
                      : "linear-gradient(180deg, #FF8FC6 0%, #FF5D9E 100%)",
                  color: "#ffffff",
                }}
              >
                💖
              </div>
              <h3 style={{ fontSize: 19 }}>팝컬러 냥이 도감</h3>
              <p style={{ margin: 0, fontSize: 13, opacity: 0.86 }}>
                18종 고양이들의 성격과 매력을 한눈에 만나보세요
              </p>
            </button>

            <button
              type="button"
              className={`vet-feature-card ${
                activeTab === "README" ? "featured" : ""
              }`}
              onClick={() => setActiveTab("README")}
            >
              <div
                className="bubble-icon"
                style={{
                  background:
                    activeTab === "README"
                      ? "rgba(255,255,255,0.28)"
                      : "linear-gradient(180deg, #FFD859 0%, #FFB020 100%)",
                  color: "#ffffff",
                }}
              >
                <Code2 size={24} />
              </div>
              <h3 style={{ fontSize: 19 }}>README 움직이는 배지</h3>
              <p style={{ margin: 0, fontSize: 13, opacity: 0.86 }}>
                깃허브 프로필에서 아장아장 걸어 다니는 실시간 SVG
              </p>
            </button>

            <button
              type="button"
              className={`vet-feature-card ${
                activeTab === "SHOP" ||
                activeTab === "AUCTION" ||
                activeTab === "GUILD" ||
                activeTab === "ARCADE"
                  ? "featured"
                  : ""
              }`}
              onClick={() => setActiveTab("AUCTION")}
            >
              <div
                className="bubble-icon"
                style={{
                  background:
                    activeTab === "SHOP" ||
                    activeTab === "AUCTION" ||
                    activeTab === "GUILD" ||
                    activeTab === "ARCADE"
                      ? "rgba(255,255,255,0.28)"
                      : "linear-gradient(180deg, #5CE6DC 0%, #26C4B8 100%)",
                  color: "#ffffff",
                }}
              >
                🏆
              </div>
              <h3 style={{ fontSize: 19 }}>상점·경매장·길드·랭킹</h3>
              <p style={{ margin: 0, fontSize: 13, opacity: 0.86 }}>
                유저 간 냥이 입양 거래와 길드 라운지, OX 퀴즈까지!
              </p>
            </button>
          </div>

          {/* Quick Sub-Pills for Market / Social Tabs */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 8,
              marginTop: 18,
              flexWrap: "wrap",
            }}
          >
            <button
              className={activeTab === "SHOP" ? "btn-coral" : "btn-outline"}
              onClick={() => setActiveTab("SHOP")}
            >
              <ShoppingBag size={14} /> 포인트 상점
            </button>
            <button
              className={activeTab === "AUCTION" ? "btn-coral" : "btn-outline"}
              onClick={() => setActiveTab("AUCTION")}
            >
              <Gavel size={14} /> 냥이 경매장 ({boot?.statistics.activeAuctions ?? 0})
            </button>
            <button
              className={activeTab === "GUILD" ? "btn-coral" : "btn-outline"}
              onClick={() => setActiveTab("GUILD")}
            >
              <Shield size={14} /> 고양이 길드 ({boot?.guilds.length ?? 0})
            </button>
            <button
              className={activeTab === "ARCADE" ? "btn-coral" : "btn-outline"}
              onClick={() => setActiveTab("ARCADE")}
            >
              <Trophy size={14} /> 주간 랭킹 & OX 퀴즈
            </button>
          </div>
        </section>

        {/* ================= ACTIVE WORKSPACE CONTENT ================= */}
        <main>
          {boot && activeTab === "CATTERY" && (
            <CatterySection
              user={user}
              catalogCats={boot.catalog.cats}
              onUserUpdated={handleUserUpdated}
              onRequireAuth={focusConnectInput}
              farmCacheBust={farmCacheBust}
            />
          )}

          {boot && activeTab === "SHOWCASE" && (
            <PopCharacterShowcase
              cats={boot.catalog.cats}
              ownedTypes={ownedTypes}
              onGoAdopt={() => setActiveTab("CATTERY")}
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

        {/* ================= BOTTOM COZY CARE CALLOUT STRIP ================= */}
        <section
          className="pf-card linen"
          style={{
            marginTop: 40,
            display: "grid",
            gridTemplateColumns: "1.2fr 0.8fr",
            alignItems: "center",
            gap: 24,
            padding: "26px 34px",
          }}
        >
          <div>
            <span style={{ fontSize: 13, fontWeight: 800, color: "var(--coral-main)" }}>
              Professional GitHub Cat Care
            </span>
            <h2 style={{ fontSize: 28, marginTop: 4 }}>
              내 프로필 README에도 귀여운 냥이를 분양해 보세요!
            </h2>
            <p
              style={{
                margin: "8px 0 18px",
                color: "var(--muted-cocoa)",
                fontSize: 14.5,
                fontWeight: 600,
              }}
            >
              한 줄로 아장아장 산책하는 Line Mode와 최대 30마리가 뛰어노는 Farm Mode 모두
              복사 한 번으로 바로 적용됩니다.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                className="btn-coral"
                onClick={() => selectTabAndScroll("README")}
              >
                README 배지 만들러 가기
              </button>
              <button
                className="btn-lime"
                onClick={() => selectTabAndScroll("ARCADE")}
              >
                OX 퀴즈 풀고 프리즘냥 받기
              </button>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <CatAvatar type="SIAMESE_CAT" size={104} />
            <CatAvatar type="SAKURA_MUNCHKIN" size={108} />
            <CatAvatar type="MACKEREL_CAT" size={104} />
          </div>
        </section>
      </div>

      {toast && (
        <div className="toast-banner">
          <Sparkles size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
