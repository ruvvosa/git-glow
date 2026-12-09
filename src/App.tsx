import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Github,
  Crown,
  RefreshCw,
  LogOut,
} from "lucide-react";
import { CatSpecies } from "../shared/cats";
import { renderFarmModeSvg } from "../shared/catSvg";
import {
  BootstrapPayload,
  CatGuild,
  RankEntry,
  UserProfile,
  apiFetch,
  toSvgDataUri,
} from "./types";
import { CatAvatar, TierBadge } from "./components/CatAvatar";
import { GitHubLoginMorphButton } from "./components/GitHubLoginMorphButton";
import { CatterySection } from "./components/CatterySection";
import { ReadmeStudioSection } from "./components/ReadmeStudioSection";
import { MarketGuildSection } from "./components/MarketGuildSection";
import { ArcadeRankQuizSection } from "./components/ArcadeRankQuizSection";
import { GitHubQuickUseModal } from "./components/GitHubQuickUseModal";
import { AdminUsersSection } from "./components/AdminUsersSection";

type AppRoute = "HOME" | "MYPAGE" | "SHOP" | "GUILD" | "ARCADE";
type MyPageTab = "FARM" | "README" | "ADMIN";

const GRASS_LEVELS = [
  0, 1, 2, 0, 3, 2, 1, 3, 2, 3, 1, 2,
  1, 2, 3, 2, 1, 3, 2, 3, 3, 2, 3, 3,
  2, 0, 1, 3, 2, 2, 3, 1, 2, 3, 3, 3,
];
const GRASS_FILLS = ["#FFF1E8", "#FFBFC0", "#FF878B", "#C45259"];

export function App() {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [route, setRoute] = useState<AppRoute>("HOME");
  const [myPageTab, setMyPageTab] = useState<MyPageTab>("FARM");

  // Landing section states (GitAnimals /ko-KR equivalents)
  const [landingRankTab, setLandingRankTab] = useState<"PEOPLE" | "GUILD">(
    "PEOPLE"
  );
  const [rankPage, setRankPage] = useState<number>(1);
  const [petSlide, setPetSlide] = useState<number>(0);

  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    kind: "success" | "error";
  } | null>(null);
  const [farmCacheBust, setFarmCacheBust] = useState(1);
  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [heroTapCount, setHeroTapCount] = useState(0);
  const [heroSquish, setHeroSquish] = useState(false);
  const [heroEggBusy, setHeroEggBusy] = useState(false);
  const bootstrapSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  function showToast(msg: string, kind: "success" | "error" = "success") {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message: msg, kind });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((cur) => (cur?.message === msg ? null : cur));
      toastTimerRef.current = null;
    }, 4500);
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  async function loadBootstrap() {
    const seq = ++bootstrapSeqRef.current;
    const data = await apiFetch<BootstrapPayload>("/api/bootstrap");
    if (seq !== bootstrapSeqRef.current) return;
    setBoot(data);
    setUser((prev) => {
      if (data.authenticated === false) return null;
      if (!data.user) return prev;
      if (
        prev &&
        prev.username.toLowerCase() === data.user.username.toLowerCase() &&
        (prev.revision ?? 0) > (data.user.revision ?? 0)
      ) {
        return prev;
      }
      return data.user;
    });
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const loginStatus = params.get("login");
    const authError = params.get("authError");
    if (loginStatus || authError) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    loadBootstrap()
      .then(() => {
        if (loginStatus === "ok") {
          setRoute("MYPAGE");
          showToast("GitHub 계정 로그인 및 커밋 동기화가 완료되었습니다!");
        } else if (authError === "oauth_not_configured") {
          showToast(
            "Vercel 환경변수에 GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET을 등록해 주세요.",
            "error"
          );
        } else if (authError) {
          showToast(
            "GitHub 로그인 중 오류가 발생했습니다. 다시 시도해 주세요.",
            "error"
          );
        }
      })
      .catch(() => {
        showToast("초기 데이터를 불러오지 못했습니다. 새로고침해 주세요.", "error");
      });
  }, []);

  function startGitHubLogin() {
    if (boot && boot.oauthConfigured === false) {
      showToast(
        "Vercel 환경변수(GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET)를 먼저 설정해 주세요."
      );
      return;
    }
    window.location.href = "/api/auth/github";
  }

  async function handleRefreshCommits() {
    if (!user) {
      startGitHubLogin();
      return;
    }
    setSyncing(true);
    try {
      const res = await apiFetch<{
        user: UserProfile;
        newlyAdoptedCats: Array<{ id: string }>;
        earnedPoints: number;
      }>("/api/users/sync", {
        method: "POST",
        body: JSON.stringify({ username: user.username }),
      });
      bootstrapSeqRef.current++;
      setUser(res.user);
      setFarmCacheBust((n) => n + 1);
      await loadBootstrap();

      if (res.newlyAdoptedCats.length > 0) {
        showToast(
          `@${res.user.username} · 식빵냥 ${res.newlyAdoptedCats.length}마리와 +${res.earnedPoints.toLocaleString()}P가 도착했어요!`
        );
      } else {
        showToast(
          `@${res.user.username} 최신 커밋 동기화 완료 (${res.user.contributions.toLocaleString()} 커밋)`
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "GitHub 동기화 실패",
        "error"
      );
    } finally {
      setSyncing(false);
    }
  }

  async function handleLogout() {
    try {
      bootstrapSeqRef.current++;
      await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
      setUser(null);
      setMyPageTab("FARM");
      setRoute("HOME");
      await loadBootstrap();
      showToast("로그아웃되었습니다.");
    } catch {
      // ignore
    }
  }

  function handleUserUpdated(nextUser: UserProfile, toastMessage?: string) {
    bootstrapSeqRef.current++;
    setUser(nextUser);
    setFarmCacheBust((n) => n + 1);
    if (toastMessage) showToast(toastMessage);
  }

  function navigateTo(next: AppRoute) {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleHeroCatTap() {
    setHeroSquish(true);
    window.setTimeout(() => setHeroSquish(false), 160);
    if (heroEggBusy) return;

    const nextCount = heroTapCount + 1;
    if (nextCount < 5) {
      setHeroTapCount(nextCount);
      return;
    }

    setHeroTapCount(0);
    if (!user) {
      showToast("숨겨진 길쭉한 식빵냥을 발견했어요! GitHub 로그인 후 다시 5번 쓰다듬으면 바로 합류합니다.");
      return;
    }
    if (user.cats.some((c) => c.type === "LONG_CALICO_CAT")) {
      showToast("이미 [길쭉 삼색 식빵냥]을 농장에 데려왔어요! 마이페이지에서 확인해 보세요.");
      return;
    }

    setHeroEggBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; alreadyOwned: boolean }>(
        "/api/easter-egg/long-cat",
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      handleUserUpdated(
        res.user,
        res.alreadyOwned
          ? "이미 [길쭉 삼색 식빵냥]이 농장에서 산책 중이에요!"
          : "비밀 이스터에그 발견! [길쭉 삼색 식빵냥]이 농장에 합류했어요!"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "이스터에그 고양이를 데려오지 못했습니다.",
        "error"
      );
    } finally {
      setHeroEggBusy(false);
    }
  }

  const catalogCats: CatSpecies[] = (boot?.catalog.cats ?? []).filter(
    (c) => !c.adminOnly && !c.secretOnly
  );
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
            Git <span>Cat</span>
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
              상점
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
              className={`ga-nav-item ${route === "ARCADE" ? "active" : ""}`}
              onClick={() => navigateTo("ARCADE")}
            >
              미니게임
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
                className="btn-outline ga-gnb-sync-btn"
                title={syncing ? "동기화 중..." : "커밋 갱신"}
                aria-label={syncing ? "동기화 중..." : "커밋 갱신"}
                style={{ height: 38, padding: "0 13px", fontSize: 12.5 }}
                disabled={syncing}
                onClick={handleRefreshCommits}
              >
                <RefreshCw size={13} />{" "}
                <span className="ga-gnb-sync-label">
                  {syncing ? "동기화..." : "커밋 갱신"}
                </span>
              </button>
              <button
                type="button"
                className="ga-icon-btn"
                title="로그아웃"
                onClick={handleLogout}
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="ga-login-btn"
              onClick={startGitHubLogin}
            >
              <Github size={16} /> 로그인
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
          {/* BAND 1: HERO (LEFT CAT / RIGHT LARGE WORDMARK + GITHUB LOGIN CTA) */}
          <section className="ga-hero-band">
            <div className="ga-hero-inner">
              <div className="ga-hero-pet-col">
                <button
                  type="button"
                  onClick={() => void handleHeroCatTap()}
                  aria-label="삼색 식빵냥"
                  style={{
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    transform: heroSquish ? "scale(1.08, 0.9)" : "scale(1)",
                    transition: "transform 0.14s cubic-bezier(0.34, 1.45, 0.64, 1)",
                  }}
                >
                  <CatAvatar type="CALICO_CAT" size={300} />
                </button>
              </div>

              <div className="ga-hero-copy-col">
                <h1 className="ga-hero-wordmark">
                  Git <span>Cat</span>
                </h1>

                <div className="ga-hero-sync-row">
                  {user ? (
                    <button
                      type="button"
                      className="ga-hero-cta"
                      onClick={() => navigateTo("MYPAGE")}
                    >
                      내 식빵냥 농장 열기
                    </button>
                  ) : (
                    <GitHubLoginMorphButton onLogin={startGitHubLogin} />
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
                  GITCAT WEEKLY CONTRIBUTION CHAMPIONSHIP
                </div>

                <div className="ga-arcade-screen">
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

          {/* BAND 3: CATALOG PETS (3-COL STATS + 3X3 GRID CAROUSEL) */}
          <section className="ga-pets-band">
            <div className="ga-band-center">
              <h2 className="ga-band-title">{catalogCats.length || 27}+ Available Pets</h2>
              <p className="ga-band-sub">
                각기 다른 무늬와 개성을 가진 {catalogCats.length || 27}종 손그림 모찌 식빵냥 도감
              </p>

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
                    {(catalogCats.length || 27).toLocaleString()}종
                  </div>
                  <div className="ga-stat-caption">수집 가능 식빵냥</div>
                </div>
              </div>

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
                  onClick={() =>
                    user ? navigateTo("MYPAGE") : startGitHubLogin()
                  }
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
                        onClick={() =>
                          user ? navigateTo("MYPAGE") : startGitHubLogin()
                        }
                      >
                        {user ? "농장 가기" : "로그인"}
                      </button>
                    </div>
                  </div>
                </div>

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
                      상점 카드팩 뽑기로 입양
                    </h3>
                    <p
                      style={{
                        marginTop: 8,
                        fontSize: 14.5,
                        color: "var(--ink-secondary)",
                        fontWeight: 600,
                      }}
                    >
                      적립한 커밋 포인트로 카드팩과 희귀 프리즘 캡슐을 열어 홀로그램 식빵냥을 수집하세요.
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
                      상점 바로가기 →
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
                {catalogCats.length || 27}종의 다양한 손그림 식빵냥을 입양하고
                <br />내 GitHub README에서 키워보세요
              </h2>
              <button
                type="button"
                className="ga-hero-cta"
                onClick={() =>
                  user ? navigateTo("MYPAGE") : startGitHubLogin()
                }
              >
                {user ? "내 식빵냥 키우러 가기" : "GitHub 로그인하고 시작하기"}
              </button>
            </div>
          </section>
        </main>
      )}

      {/* ================= ROUTE: MYPAGE (LEFT PROFILE RAIL + RIGHT CONTENT) ================= */}
      {route === "MYPAGE" && boot && (
        <div className="ga-subpage-wrap">
          <div className="ga-mypage-layout">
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

              {user ? (
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="btn-coral"
                    style={{ flex: 1, padding: "8px 10px", fontSize: 12.5 }}
                    disabled={syncing}
                    onClick={handleRefreshCommits}
                  >
                    <RefreshCw size={13} />{" "}
                    {syncing ? "갱신 중..." : "커밋 새로고침"}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: "8px 11px", fontSize: 12.5 }}
                    onClick={handleLogout}
                    title="로그아웃"
                  >
                    <LogOut size={13} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-coral"
                  style={{ width: "100%" }}
                  onClick={startGitHubLogin}
                >
                  <Github size={15} /> GitHub 로그인
                </button>
              )}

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
                {boot.isAdmin && (
                  <button
                    type="button"
                    className={`ga-rail-btn ${
                      myPageTab === "ADMIN" ? "active" : ""
                    }`}
                    onClick={() => setMyPageTab("ADMIN")}
                  >
                    <span>운영자 유저 현황</span>
                    <span>ADMIN</span>
                  </button>
                )}
              </div>
            </aside>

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
                    </div>
                    <div className="ga-farm-preview-stage">
                      <img
                        src={
                          user
                            ? toSvgDataUri(
                                renderFarmModeSvg({
                                  username: user.username,
                                  contributions: user.contributions,
                                  points: user.points,
                                  backgroundId: user.equippedBackground,
                                  cats: user.cats,
                                })
                              )
                            : `/api/render/farm/nyan-architect?v=${farmCacheBust}`
                        }
                        alt="GitCat Sanctuary"
                        style={{ width: "100%", height: "auto", display: "block" }}
                      />
                      <button
                        type="button"
                        className="ga-farm-quickuse-btn"
                        onClick={() => setGithubModalOpen(true)}
                      >
                        <Github size={14} /> 깃허브에서 바로 사용하기
                      </button>
                    </div>
                  </div>

                  <CatterySection
                    user={user}
                    catalogCats={boot.catalog.cats}
                    onUserUpdated={handleUserUpdated}
                    onNotify={showToast}
                    onRequireAuth={startGitHubLogin}
                  />
                </>
              ) : myPageTab === "ADMIN" && boot.isAdmin ? (
                <AdminUsersSection onNotify={showToast} />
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

      {/* ================= ROUTE: SHOP ================= */}
      {route === "SHOP" && boot && (
        <div className="ga-subpage-wrap">
          <MarketGuildSection
            mode="MARKET"
            user={user}
            catalogCats={catalogCats}
            backgrounds={boot.catalog.backgrounds}
            shopItems={boot.catalog.shopItems}
            guilds={boot.guilds}
            onUserUpdated={handleUserUpdated}
            onNotify={showToast}
            onGuildsUpdated={(nextGuilds: CatGuild[]) =>
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={startGitHubLogin}
          />
        </div>
      )}

      {/* ================= ROUTE: GUILD ================= */}
      {route === "GUILD" && boot && (
        <div className="ga-subpage-wrap">
          <MarketGuildSection
            mode="GUILD"
            user={user}
            catalogCats={catalogCats}
            backgrounds={boot.catalog.backgrounds}
            shopItems={boot.catalog.shopItems}
            guilds={boot.guilds}
            onUserUpdated={handleUserUpdated}
            onNotify={showToast}
            onGuildsUpdated={(nextGuilds: CatGuild[]) =>
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={startGitHubLogin}
          />
        </div>
      )}

      {/* ================= ROUTE: MINIGAME ARCADE & RANKING ================= */}
      {route === "ARCADE" && boot && (
        <div className="ga-subpage-wrap">
          <ArcadeRankQuizSection
            user={user}
            catalogCats={catalogCats}
            backgrounds={boot.catalog.backgrounds}
            shopItems={boot.catalog.shopItems}
            guilds={boot.guilds}
            rankingsUser={boot.rankingsUser}
            rankingsGuild={boot.rankingsGuild}
            minigames={boot.catalog.minigames}
            onUserUpdated={handleUserUpdated}
            onNotify={showToast}
            onGuildsUpdated={(nextGuilds: CatGuild[]) =>
              setBoot((prev) => (prev ? { ...prev, guilds: nextGuilds } : prev))
            }
            onRequireAuth={startGitHubLogin}
          />
        </div>
      )}

      {/* ================= 6. CLEAN WORKSPACE FOOTER ================= */}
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
                <strong>상점</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  카드팩 · 배경 · 특식
                </span>
              </button>
              <button
                type="button"
                className="ga-footer-mini-card"
                onClick={() => navigateTo("ARCADE")}
              >
                <strong>길드 · 미니게임</strong>
                <span style={{ fontSize: 12, opacity: 0.72 }}>
                  아케이드 포인트 · 길드 타워
                </span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {toast && (
        <div
          className={`toast-banner ${toast.kind === "error" ? "is-error" : ""}`}
          role={toast.kind === "error" ? "alert" : "status"}
        >
          {toast.kind === "error" ? (
            <AlertCircle size={15} color="#FF878B" />
          ) : (
            <Sparkles size={15} color="#FBB489" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <GitHubQuickUseModal
        open={githubModalOpen}
        user={user}
        farmCacheBust={farmCacheBust}
        onRequireAuth={startGitHubLogin}
        onOpenStudio={() => {
          setMyPageTab("README");
          navigateTo("MYPAGE");
        }}
        onNotify={showToast}
        onClose={() => setGithubModalOpen(false)}
      />
    </div>
  );
}
