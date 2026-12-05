import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  GitCommit,
  ChevronLeft,
  ChevronRight,
  Github,
  Link2,
  Crown,
} from "lucide-react";
import { CatSpecies } from "../shared/cats";
import {
  BootstrapPayload,
  CatGuild,
  RankEntry,
  UserProfile,
  apiFetch,
} from "./types";
import { CatAvatar, TierBadge } from "./components/CatAvatar";
import { CatterySection } from "./components/CatterySection";
import { ReadmeStudioSection } from "./components/ReadmeStudioSection";
import { MarketGuildSection } from "./components/MarketGuildSection";
import { ArcadeRankQuizSection } from "./components/ArcadeRankQuizSection";

type AppRoute = "HOME" | "MYPAGE" | "SHOP" | "GUILD" | "QUIZ";
type MyPageTab = "FARM" | "README";

const STORAGE_KEY = "gitpet.activeUsername";
const LEGACY_STORAGE_KEY = "gitglow.activeUsername";

const GRASS_LEVELS = [
  0, 1, 2, 0, 3, 2, 1, 3, 2, 3, 1, 2,
  1, 2, 3, 2, 1, 3, 2, 3, 3, 2, 3, 3,
  2, 0, 1, 3, 2, 2, 3, 1, 2, 3, 3, 3,
];
const GRASS_FILLS = ["#FFF1E8", "#FFBFC0", "#FF878B", "#C45259"];

export function App() {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [usernameInput, setUsernameInput] = useState<string>("");
  const [route, setRoute] = useState<AppRoute>("HOME");
  const [myPageTab, setMyPageTab] = useState<MyPageTab>("FARM");

  // Landing section states (GitAnimals /ko-KR equivalents)
  const [landingRankTab, setLandingRankTab] = useState<"PEOPLE" | "GUILD">(
    "PEOPLE"
  );
  const [rankPage, setRankPage] = useState<number>(1);
  const [petSlide, setPetSlide] = useState<number>(0);

  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [farmCacheBust, setFarmCacheBust] = useState(1);
  const heroInputRef = useRef<HTMLInputElement | null>(null);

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
    simulateCommitsDelta?: number,
    openMyPageAfter = false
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
          `@${res.user.username} 연동 완료 (누적 ${res.user.contributions.toLocaleString()} 커밋)`
        );
      }
      if (openMyPageAfter) {
        setRoute("MYPAGE");
        window.scrollTo({ top: 0, behavior: "smooth" });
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

  function goHomeAndFocusLogin() {
    setRoute("HOME");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => heroInputRef.current?.focus(), 200);
  }

  function navigateTo(next: AppRoute) {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const catalogCats: CatSpecies[] = boot?.catalog.cats ?? [];
  const totalSlides = Math.max(1, Math.ceil(catalogCats.length / 9));
  const slidePets = catalogCats.slice(petSlide * 9, petSlide * 9 + 9);

  const activeRanks: RankEntry[] =
    landingRankTab === "PEOPLE"
      ? boot?.rankingsUser.ranks ?? []
      : boot?.rankingsGuild.ranks ?? [];
  const podiumSecond = activeRanks[1];
  const podiumFirst = activeRanks[0];
  const podiumThird = activeRanks[2];
  const tableRanks =
    rankPage === 1 ? activeRanks.slice(3, 8) : activeRanks.slice(8, 13);

  const nextPetProgress = user ? user.contributions % 30 : 0;
  const nextPetPct = Math.round((nextPetProgress / 30) * 100);
  const visibleCount = user?.cats.filter((c) => c.visible).length ?? 0;

  return (
    <div>
      {/* ================= 1. FULL-BLEED 60PX WHITE TOP GNB ================= */}
      <header className="ga-gnb">
        <div className="ga-gnb-left">
          <button
            type="button"
            className="ga-logo-btn"
            onClick={() => navigateTo("HOME")}
          >
            Git <span>Pet</span>
          </button>

          <nav className="ga-nav-links" aria-label="주 메뉴">
            <button
              type="button"
              className={`ga-nav-item ${route === "HOME" ? "active" : ""}`}
              onClick={() => navigateTo("HOME")}
            >
              홈
            </button>
            <button
              type="button"
              className={`ga-nav-item ${route === "MYPAGE" ? "active" : ""}`}
              onClick={() => navigateTo("MYPAGE")}
            >
              마이페이지
            </button>
            <button
              type="button"
              className={`ga-nav-item ${route === "SHOP" ? "active" : ""}`}
              onClick={() => navigateTo("SHOP")}
            >
              상점 · 경매장
            </button>
            <button
              type="button"
              className={`ga-nav-item ${route === "GUILD" ? "active" : ""}`}
              onClick={() => navigateTo("GUILD")}
            >
              길드
            </button>
            <button
              type="button"
              className={`ga-nav-item ${route === "QUIZ" ? "active" : ""}`}
              onClick={() => navigateTo("QUIZ")}
            >
              OX 퀴즈
            </button>
          </nav>
        </div>

        <div className="ga-gnb-right">
          {user ? (
            <>
              <button
                type="button"
                className="ga-login-btn"
                onClick={() => navigateTo("MYPAGE")}
              >
                @{user.username} · {user.points.toLocaleString()}P
              </button>
              <button
                type="button"
                className="btn-coral"
                style={{ height: 38, padding: "0 14px", fontSize: 12.5 }}
                disabled={syncing}
                onClick={() => handleSync(undefined, 30)}
              >
                <GitCommit size={13} /> +30 커밋
              </button>
            </>
          ) : (
            <button
              type="button"
              className="ga-login-btn"
              onClick={goHomeAndFocusLogin}
            >
              로그인
            </button>
          )}
          <a
            className="ga-icon-btn"
            href="https://github.com/ruvvosa/git-glow"
            target="_blank"
            rel="noreferrer"
            title="GitHub Repository"
          >
            <Github size={20} />
          </a>
        </div>
      </header>

      {/* ================= ROUTE: HOME (EXACT GITANIMALS LANDING PLACEMENT) ================= */}
      {route === "HOME" && (
        <main>
          {/* BAND 1: HERO (LEFT PET / RIGHT WORDMARK + SUBTITLE + CTA) */}
          <section className="ga-hero-band">
            <div className="ga-hero-inner">
              <div className="ga-hero-pet-col">
                <CatAvatar type="CALICO_CAT" size={300} />
              </div>

              <div className="ga-hero-copy-col">
                <div className="ga-hero-wordmark">
                  Git <span>Pet</span>
                </div>
                <h1 className="ga-hero-subtitle">
                  GitPet에 따스한 봄이 찾아왔어요!
                  <br />
                  커밋으로 구워지는 손그림 식빵냥을
                  <br />
                  지금 바로 수집해 보세요!
                </h1>

                <form
                  className="ga-hero-sync-row"
                  onSubmit={(e) => handleSync(e, undefined, true)}
                >
                  <div className="ga-hero-input-wrap">
                    <span style={{ fontWeight: 800, color: "var(--deep-rose)" }}>
                      @
                    </span>
                    <input
                      ref={heroInputRef}
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="GitHub 아이디 (예: ruvvosa)"
                    />
                  </div>
                  <button
                    type="submit"
                    className="ga-hero-cta"
                    disabled={syncing}
                  >
                    {syncing
                      ? "연동 중..."
                      : user
                      ? "내 식빵냥 농장 열기"
                      : "지금 식빵냥 데려오기"}
                  </button>
                </form>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={syncing}
                    onClick={() => handleSync(undefined, 30, true)}
                  >
                    <GitCommit size={14} /> 커밋 +30 데모 체험하기
                  </button>
                  {user && (
                    <button
                      type="button"
                      className="btn-lilac"
                      onClick={() => {
                        setMyPageTab("README");
                        navigateTo("MYPAGE");
                      }}
                    >
                      README 배지 복사하기 →
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* BAND 2: CENTERED ARCADE RANKING CABINET */}
          <section className="ga-ranking-band">
            <div className="ga-band-center">
              <h2 className="ga-band-title">Ranking</h2>
              <p className="ga-band-sub">
                주간 커밋 랭킹에 따라 최대 10,000P 보상을 받을 수 있어요!
              </p>

              <div className="ga-arcade-cabinet">
                <div className="ga-arcade-top-marquee">
                  GITPET WEEKLY CONTRIBUTION CHAMPIONSHIP
                </div>

                <div className="ga-arcade-screen">
                  {/* Top Centered People | Guild Toggle */}
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <div className="gp-segmented">
                      <button
                        type="button"
                        className={`gp-seg-btn ${
                          landingRankTab === "PEOPLE" ? "active" : ""
                        }`}
                        onClick={() => {
                          setLandingRankTab("PEOPLE");
                          setRankPage(1);
                        }}
                      >
                        People
                      </button>
                      <button
                        type="button"
                        className={`gp-seg-btn ${
                          landingRankTab === "GUILD" ? "active" : ""
                        }`}
                        onClick={() => {
                          setLandingRankTab("GUILD");
                          setRankPage(1);
                        }}
                      >
                        Guild
                      </button>
                    </div>
                  </div>

                  {/* 3-Place Podium: 2 (Left) | 1 (Center Tallest) | 3 (Right) */}
                  <div className="ga-podium-3">
                    {podiumSecond ? (
                      <div className="ga-podium-slot">
                        <span className="mention-chip">2위</span>
                        <CatAvatar type={podiumSecond.catType} size={58} />
                        <div style={{ fontWeight: 800, fontSize: 14 }}>
                          {podiumSecond.name}
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 800,
                            color: "var(--deep-rose)",
                          }}
                        >
                          {podiumSecond.contributions.toLocaleString()} 커밋
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    {podiumFirst ? (
                      <div className="ga-podium-slot first">
                        <span className="tier-pill tier-EVO">
                          <Crown size={11} style={{ marginRight: 4 }} /> 1위
                        </span>
                        <CatAvatar type={podiumFirst.catType} size={74} />
                        <div style={{ fontWeight: 900, fontSize: 15.5 }}>
                          {podiumFirst.name}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 900,
                            color: "var(--deep-rose)",
                          }}
                        >
                          {podiumFirst.contributions.toLocaleString()} 커밋
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}

                    {podiumThird ? (
                      <div className="ga-podium-slot">
                        <span className="mention-chip">3위</span>
                        <CatAvatar type={podiumThird.catType} size={58} />
                        <div style={{ fontWeight: 800, fontSize: 14 }}>
                          {podiumThird.name}
                        </div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 800,
                            color: "var(--deep-rose)",
                          }}
                        >
                          {podiumThird.contributions.toLocaleString()} 커밋
                        </div>
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>

                  {/* Ranks 4–8 Table */}
                  <div className="ga-rank-table">
                    {tableRanks.map((row) => (
                      <div key={row.id} className="ga-rank-row">
                        <strong style={{ color: "var(--ink-secondary)" }}>
                          #{row.rank}
                        </strong>
                        <CatAvatar
                          type={row.catType}
                          size={38}
                          animated={false}
                        />
                        <div style={{ fontWeight: 700 }}>{row.name}</div>
                        <strong style={{ color: "var(--deep-rose)" }}>
                          {row.contributions.toLocaleString()}
                        </strong>
                      </div>
                    ))}
                  </div>

                  {/* Numeric Pagination */}
                  {activeRanks.length > 8 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        gap: 6,
                        marginTop: 14,
                      }}
                    >
                      {[1, 2].map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={
                            rankPage === p ? "btn-coral" : "btn-outline"
                          }
                          style={{ padding: "4px 11px", fontSize: 12 }}
                          onClick={() => setRankPage(p)}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Arcade Deck: Joystick Left + 3 Colored Buttons Right */}
                <div className="ga-arcade-deck">
                  <div className="ga-joystick">
                    <div className="ga-joystick-ball" />
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: "#ffffff",
                      }}
                    >
                      SELECT · PEOPLE / GUILD
                    </span>
                  </div>
                  <div className="ga-deck-buttons">
                    <span
                      className="ga-deck-dot"
                      style={{ background: "#FBB489" }}
                    />
                    <span
                      className="ga-deck-dot"
                      style={{ background: "#FFBFC0" }}
                    />
                    <span
                      className="ga-deck-dot"
                      style={{ background: "#FFFFFF" }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BAND 3: 18+ AVAILABLE PETS (3-COL STATS + 3X3 GRID CAROUSEL) */}
          <section className="ga-pets-band">
            <div className="ga-band-center">
              <h2 className="ga-band-title">18+ Available Pets</h2>
              <p className="ga-band-sub">
                각기 다른 무늬와 개성을 가진 18종 손그림 모찌 식빵냥 도감
              </p>

              {/* Centered 3-Column Metrics Card */}
              <div className="ga-stats-3bar">
                <div>
                  <div className="ga-stat-num">
                    {((boot?.statistics.userCount ?? 4) + 120).toLocaleString()}+
                  </div>
                  <div className="ga-stat-caption">활동 중인 집사</div>
                </div>
                <div>
                  <div className="ga-stat-num">
                    {(
                      (boot?.statistics.totalAdoptedCats ?? 18) + 840
                    ).toLocaleString()}
                    +
                  </div>
                  <div className="ga-stat-caption">입양된 총 식빵냥</div>
                </div>
                <div>
                  <div className="ga-stat-num">
                    {(boot?.statistics.activeAuctions ?? 4).toLocaleString()}+
                  </div>
                  <div className="ga-stat-caption">경매장 등록 매물</div>
                </div>
              </div>

              {/* 3x3 Grid Carousel with Left/Right Circular Arrows */}
              <div className="ga-carousel-wrap">
                <button
                  type="button"
                  className="ga-carousel-arrow"
                  aria-label="이전 페이지"
                  onClick={() =>
                    setPetSlide((s) => (s - 1 + totalSlides) % totalSlides)
                  }
                >
                  <ChevronLeft size={20} />
                </button>

                <div className="ga-pets-3x3">
                  {slidePets.map((sp) => (
                    <div key={sp.type} className="ga-pet-showcase-card">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                        }}
                      >
                        <TierBadge dropRate={sp.dropRate} grade={sp.grade} />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          padding: "8px 0",
                        }}
                      >
                        <CatAvatar type={sp.type} size={108} />
                      </div>

                      <div className="ga-pet-rate-bar">
                        <span>{sp.nameKo}</span>
                        <span style={{ color: "var(--deep-rose)" }}>
                          {sp.dropRate}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="ga-carousel-arrow"
                  aria-label="다음 페이지"
                  onClick={() => setPetSlide((s) => (s + 1) % totalSlides)}
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              <div style={{ marginTop: 32 }}>
                <button
                  type="button"
                  className="ga-hero-cta"
                  onClick={() => navigateTo("MYPAGE")}
                >
                  내 농장 & 전체 도감 보기 ({petSlide + 1}/{totalSlides})
                </button>
              </div>
            </div>
          </section>

          {/* BAND 4: TWO WAYS TO HAVE PETS (2 EQUAL TALL CARDS SIDE-BY-SIDE) */}
          <section className="ga-twoways-band">
            <div className="ga-band-center">
              <h2 className="ga-band-title">Two Ways to Have Pets</h2>
              <p className="ga-band-sub">
                커밋 보상과 포인트 상점 두 가지 방법으로 식빵냥을 모을 수 있어요
              </p>

              <div className="ga-twoways-grid">
                {/* Left Card: [1] Contributions 30 times */}
                <div className="ga-way-card way-commit">
                  <div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        opacity: 0.9,
                        marginBottom: 6,
                      }}
                    >
                      [1] Contributions 30 times
                    </div>
                    <h3 style={{ fontSize: 26, color: "#ffffff" }}>
                      커밋 30번마다 새 식빵냥 부화
                    </h3>
                    <p
                      style={{
                        marginTop: 8,
                        fontSize: 14.5,
                        opacity: 0.94,
                        fontWeight: 600,
                      }}
                    >
                      열심히 코드를 푸시해 30커밋을 채울 때마다 랜덤 확률로 새 아기 식빵냥과 포인트가 찾아옵니다.
                    </p>
                  </div>

                  <div className="ga-grass-mock">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 12.5,
                        fontWeight: 800,
                      }}
                    >
                      <span>GitHub Contributions</span>
                      <span className="tier-pill tier-EVO">New Pet +1</span>
                    </div>
                    <div className="ga-grass-cells">
                      {GRASS_LEVELS.map((lv, idx) => (
                        <div
                          key={idx}
                          className="ga-grass-cell"
                          style={{ background: GRASS_FILLS[lv] }}
                        />
                      ))}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: "var(--bg-hero-blush)",
                        padding: "10px 14px",
                        borderRadius: 12,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <CatAvatar type="SAKURA_MUNCHKIN" size={48} />
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                            봄꽃 먼치킨냥 도착!
                          </div>
                          <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                            30 Commits Milestone
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-coral"
                        style={{ padding: "6px 12px", fontSize: 12 }}
                        onClick={() => handleSync(undefined, 30, true)}
                      >
                        +30 체험
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Card: [2] Purchase Pets */}
                <div className="ga-way-card way-shop">
                  <div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: "var(--ink-secondary)",
                        marginBottom: 6,
                      }}
                    >
                      [2] Purchase Pets
                    </div>
                    <h3 style={{ fontSize: 26 }}>
                      상점 뽑기 & 경매장에서 입양
                    </h3>
                    <p
                      style={{
                        marginTop: 8,
                        fontSize: 14.5,
                        color: "var(--ink-secondary)",
                        fontWeight: 600,
                      }}
                    >
                      적립한 커밋 포인트로 가챠 캡슐을 열거나, 유저 경매장에서 다른 집사의 고레벨 식빵냥을 바로 데려오세요.
                    </p>
                  </div>

                  <div className="ga-price-stack">
                    {[
                      {
                        type: "CHEESE_CAT",
                        name: "치즈 태비냥 (데일리 입양)",
                        price: "500 P",
                      },
                      {
                        type: "RUSSIAN_BLUE_TS",
                        name: "러시안블루 TS냥 (희귀 캡슐)",
                        price: "1,500 P",
                      },
                      {
                        type: "NEBULA_SPACE_CAT",
                        name: "우주 헬멧냥 (5연속 확정팩)",
                        price: "2,200 P",
                      },
                    ].map((row) => (
                      <div key={row.type} className="ga-price-item">
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <CatAvatar type={row.type} size={46} animated={false} />
                          <span style={{ fontWeight: 800, fontSize: 13.5 }}>
                            {row.name}
                          </span>
                        </div>
                        <span
                          style={{
                            fontWeight: 900,
                            fontSize: 13.5,
                            color: "var(--deep-rose)",
                          }}
                        >
                          {row.price}
                        </span>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn-coral"
                      style={{ marginTop: 4, width: "100%" }}
                      onClick={() => navigateTo("SHOP")}
                    >
                      상점 · 경매장 바로가기 →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BAND 5: CENTERED BOTTOM CTA BANNER */}
          <section className="ga-bottom-cta-band">
            <div className="ga-band-center" style={{ gap: 22 }}>
              <CatAvatar type="CHEESE_CAT" size={140} />
              <h2 className="ga-band-title" style={{ maxWidth: 560 }}>
                18종의 다양한 손그림 식빵냥을 입양하고
                <br />내 GitHub README에서 키워보세요
              </h2>
              <button
                type="button"
                className="ga-hero-cta"
                onClick={() =>
                  user ? navigateTo("MYPAGE") : goHomeAndFocusLogin()
                }
              >
                Get a Pet · 식빵냥 키우기
              </button>
            </div>
          </section>
        </main>
      )}

      {/* ================= ROUTE: MYPAGE (LEFT PROFILE RAIL + RIGHT CONTENT) ================= */}
      {route === "MYPAGE" && boot && (
        <div className="ga-subpage-wrap">
          <div className="ga-mypage-layout">
            {/* Left Sidebar Rail (GitAnimals /mypage style) */}
            <aside className="ga-profile-rail">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div className="gp-avatar-stage" style={{ width: 58, height: 58 }}>
                  <CatAvatar
                    type={user?.cats[0]?.type ?? "CALICO_CAT"}
                    size={48}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>
                    {user ? `@${user.username}` : "비로그인 집사"}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: "var(--deep-rose)",
                    }}
                  >
                    {(user?.points ?? 0).toLocaleString()} P
                  </div>
                </div>
              </div>

              <form
                onSubmit={(e) => handleSync(e)}
                style={{ display: "flex", gap: 6 }}
              >
                <input
                  className="pf-input"
                  style={{ flex: 1, minWidth: 0, padding: "7px 10px", fontSize: 12.5 }}
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="GitHub 아이디"
                />
                <button
                  type="submit"
                  className="btn-coral"
                  style={{ padding: "7px 12px", fontSize: 12 }}
                  disabled={syncing}
                >
                  동기화
                </button>
              </form>

              <div
                style={{
                  background: "var(--bg-hero-blush)",
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                  }}
                >
                  <span>다음 부화</span>
                  <strong style={{ color: "var(--deep-rose)" }}>
                    {nextPetProgress}/30 커밋
                  </strong>
                </div>
                <div className="gp-progress-track">
                  <div
                    className="gp-progress-fill"
                    style={{ width: `${nextPetPct}%` }}
                  />
                </div>
              </div>

              <div className="ga-rail-nav">
                <button
                  type="button"
                  className={`ga-rail-btn ${
                    myPageTab === "FARM" ? "active" : ""
                  }`}
                  onClick={() => setMyPageTab("FARM")}
                >
                  <span>내 농장 · 고양이 관리</span>
                  <span>{user?.cats.length ?? 0}</span>
                </button>
                <button
                  type="button"
                  className={`ga-rail-btn ${
                    myPageTab === "README" ? "active" : ""
                  }`}
                  onClick={() => setMyPageTab("README")}
                >
                  <span>README 배지 설정</span>
                  <span>SVG</span>
                </button>
                <button
                  type="button"
                  className="ga-rail-btn"
                  onClick={() => navigateTo("SHOP")}
                >
                  <span>상점 · 경매장 이동</span>
                  <span>→</span>
                </button>
              </div>
            </aside>

            {/* Right Main Panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {myPageTab === "FARM" ? (
                <>
                  <div className="gp-card">
                    <div className="gp-section-head">
                      <div>
                        <h2 style={{ fontSize: 20 }}>내 식빵냥 농장 미리보기</h2>
                        <p className="gp-section-sub">
                          산책 배치 중 {visibleCount}/30마리 · 누적{" "}
                          {(user?.contributions ?? 0).toLocaleString()} 커밋
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn-lilac"
                        onClick={() => setMyPageTab("README")}
                      >
                        README 임베드 코드 복사 →
                      </button>
                    </div>
                    <div
                      style={{
                        borderRadius: 16,
                        overflow: "hidden",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <img
                        src={`/api/render/farm/${encodeURIComponent(
                          user?.username ?? "nyan-architect"
                        )}?v=${farmCacheBust}`}
                        alt="GitPet Sanctuary"
                        style={{ width: "100%", height: "auto", display: "block" }}
                      />
                    </div>
                  </div>

                  <CatterySection
                    user={user}
                    catalogCats={boot.catalog.cats}
                    onUserUpdated={handleUserUpdated}
                    onRequireAuth={goHomeAndFocusLogin}
                  />
                </>
              ) : (
                <ReadmeStudioSection
                  user={user}
                  backgrounds={boot.catalog.backgrounds}
                  farmCacheBust={farmCacheBust}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= ROUTE: SHOP & AUCTION ================= */}
      {route === "SHOP" && boot && (
        <div className="ga-subpage-wrap">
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
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={goHomeAndFocusLogin}
          />
        </div>
      )}

      {/* ================= ROUTE: GUILD ================= */}
      {route === "GUILD" && boot && (
        <div className="ga-subpage-wrap">
          <MarketGuildSection
            mode="GUILD"
            user={user}
            catalogCats={boot.catalog.cats}
            backgrounds={boot.catalog.backgrounds}
            shopItems={boot.catalog.shopItems}
            initialAuctions={boot.auctions}
            guilds={boot.guilds}
            onUserUpdated={handleUserUpdated}
            onGuildsUpdated={(nextGuilds: CatGuild[]) =>
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={goHomeAndFocusLogin}
          />
        </div>
      )}

      {/* ================= ROUTE: OX QUIZ & RANKING ================= */}
      {route === "QUIZ" && boot && (
        <div className="ga-subpage-wrap">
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
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={goHomeAndFocusLogin}
          />
        </div>
      )}

      {/* ================= 6. GITANIMALS-STYLE 2-ROW DARK FOOTER ================= */}
      <footer className="ga-footer-band">
        <div className="ga-footer-inner">
          <div className="ga-footer-row">
            <div className="ga-footer-label">Workspace</div>
            <div className="ga-footer-cards-4">
              <button
                type="button"
                className="ga-footer-mini-card"
                onClick={() => {
                  setMyPageTab("FARM");
                  navigateTo("MYPAGE");
                }}
              >
                <strong>마이페이지</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  농장 · 합성 · 진화
                </span>
              </button>
              <button
                type="button"
                className="ga-footer-mini-card"
                onClick={() => {
                  setMyPageTab("README");
                  navigateTo("MYPAGE");
                }}
              >
                <strong>README 배지</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  Farm / Line SVG
                </span>
              </button>
              <button
                type="button"
                className="ga-footer-mini-card"
                onClick={() => navigateTo("SHOP")}
              >
                <strong>상점 · 경매장</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  입양 · 배경 · 거래
                </span>
              </button>
              <button
                type="button"
                className="ga-footer-mini-card"
                onClick={() => navigateTo("GUILD")}
              >
                <strong>길드 · 퀴즈</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  길드 타워 · OX 보상
                </span>
              </button>
            </div>
          </div>

          <div className="ga-footer-row">
            <div className="ga-footer-label">Repositories & SVG</div>
            <div className="ga-footer-repo-list">
              <div className="ga-footer-repo-row">
                <Link2 size={15} />
                <strong>GitPet</strong>
                <a
                  href="https://github.com/ruvvosa/git-glow"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#ffffff", textDecoration: "underline" }}
                >
                  https://github.com/ruvvosa/git-glow
                </a>
              </div>
              <div className="ga-footer-repo-row">
                <Link2 size={15} />
                <span>Farm Mode</span>
                <code>GET /api/render/farm/:username</code>
              </div>
              <div className="ga-footer-repo-row">
                <Link2 size={15} />
                <span>Line Mode</span>
                <code>GET /api/render/line/:username</code>
              </div>
              <div className="ga-footer-repo-row">
                <Link2 size={15} />
                <span>Guild Mode</span>
                <code>GET /api/render/guild/:guildId</code>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {toast && (
        <div className="toast-banner">
          <Sparkles size={15} color="#FBB489" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
