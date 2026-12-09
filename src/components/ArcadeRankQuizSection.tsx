import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Play as ArcadePlay } from "../../shared/arcade";
import {
  ArrowLeft,
  CheckCircle2,
  Gamepad2,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  CAT_BY_TYPE,
  CatSpecies,
  FarmBackground,
  MINIGAME_BY_ID,
  MINIGAME_DAILY_POINT_CAP,
  MinigameId,
  MinigameMeta,
  ShopItem,
} from "../../shared/cats";
import {
  CatGuild,
  MinigameRewardResponse,
  RankPayload,
  UserProfile,
  apiFetch,
} from "../types";
import { CatAvatar } from "./CatAvatar";
import { MarketGuildSection } from "./MarketGuildSection";
import { CardMatchGame } from "./minigames/CardMatchGame";
import { ChuruCatchGame } from "./minigames/ChuruCatchGame";
import { LoafBakeGame } from "./minigames/LoafBakeGame";
import { TowerPetGame } from "./minigames/TowerPetGame";

interface Props {
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  backgrounds: FarmBackground[];
  shopItems: ShopItem[];
  guilds: CatGuild[];
  rankingsUser: RankPayload;
  rankingsGuild: RankPayload;
  minigames: MinigameMeta[];
  defaultSubView?: "ARCADE" | "RANK" | "GUILD";
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onGuildsUpdated: (guilds: CatGuild[]) => void;
  onRequireAuth: () => void;
}

interface GameSettlement {
  gameId: MinigameId;
  score: number;
  summary: string;
  awardedPoints: number;
  dailyPointsEarned: number;
  dailyCap: number;
  bestScore: number;
  isNewBest: boolean;
  prismCatAwarded: boolean;
  isGuest: boolean;
  failed?: boolean;
}

const PODIUM_RINGS = ["#FFEAE9", "#FFF1E8", "#FFE4E5", "#FFF7F5"];

function getClientKstDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function ArcadeRankQuizSection({
  user,
  catalogCats,
  backgrounds,
  shopItems,
  guilds,
  rankingsUser,
  rankingsGuild,
  minigames,
  defaultSubView = "ARCADE",
  onUserUpdated,
  onNotify,
  onGuildsUpdated,
  onRequireAuth,
}: Props) {
  const [subView, setSubView] = useState<"ARCADE" | "RANK" | "GUILD">(
    defaultSubView
  );
  const [rankTab, setRankTab] = useState<"PEOPLE" | "GUILD">("PEOPLE");
  const [activeGameId, setActiveGameId] = useState<MinigameId | null>(null);
  const generation = useRef(0);
  useEffect(() => () => { ++generation.current; }, []);
  const [run,setRun] = useState<(ArcadePlay & {runId:string; generation:number}) | null>(null);
  const [selectedCatId, setSelectedCatId] = useState<string>("");
  const [settling, setSettling] = useState(false);
  const [settlement, setSettlement] = useState<GameSettlement | null>(null);

  const activeRanks =
    rankTab === "PEOPLE" ? rankingsUser.ranks : rankingsGuild.ranks;
  const topFour = activeRanks.slice(0, 4);

  const todayKst = getClientKstDate();
  const mgProgress = user?.minigame;
  const dailyPointsEarned =
    mgProgress && mgProgress.dailyDate === todayKst
      ? mgProgress.dailyPointsEarned
      : 0;
  const clearedIds = mgProgress?.clearedGameIds ?? [];
  const bestScores = mgProgress?.bestScores ?? {};

  const playerCatOptions = useMemo(() => {
    if (!user || user.cats.length === 0) return [];
    const seen = new Set<string>();
    return user.cats.filter((c) => {
      if (c.type === "LONG_CALICO_CAT") return false;
      if (seen.has(c.type)) return false;
      seen.add(c.type);
      return true;
    });
  }, [user]);

  const activePlayerCatType = useMemo(() => {
    if (selectedCatId) {
      const found = user?.cats.find((c) => c.id === selectedCatId);
      if (found && found.type !== "LONG_CALICO_CAT") return found.type;
    }
    if (playerCatOptions.length > 0) {
      return playerCatOptions[0].type;
    }
    return "CHEESE_CAT";
  }, [selectedCatId, user, playerCatOptions]);

  async function startGame(gameId: MinigameId) {
    const id = ++generation.current;
    setSettling(false);
    setSettlement(null);
    setActiveGameId(null);
    try {
      const ticket = user ? await apiFetch<{seed:number; runId:string}>("/api/minigames/start",{
        method:"POST",body:JSON.stringify({username:user.username,gameId}),
      }) : {seed: Math.random()*2**32, runId:"guest"};
      if (id !== generation.current) return;
      setRun({...ticket,inputs:[],generation:id});
      setActiveGameId(gameId);
    } catch(err) {
      if (id === generation.current) onNotify?.(err instanceof Error ? err.message : "게임 시작 실패","error");
    }
  }

  function backToLobby() {
    ++generation.current;
    setSettling(false);
    setRun(null);
    setActiveGameId(null);
    setSettlement(null);
  }

  async function handleGameFinished(
    gameId: MinigameId,
    rawScore: number,
    summary: string
  ) {
    if (!run || run.generation !== generation.current) return;
    const current = () => run.generation === generation.current;
    const meta = MINIGAME_BY_ID[gameId];
    const clampedScore = Math.max(0, Math.min(meta.maxScore, Math.round(rawScore)));

    if (!user) {
      setSettlement({
        gameId,
        score: clampedScore,
        summary,
        awardedPoints: 0,
        dailyPointsEarned: 0,
        dailyCap: MINIGAME_DAILY_POINT_CAP,
        bestScore: clampedScore,
        isNewBest: clampedScore > 0,
        prismCatAwarded: false,
        isGuest: true,
      });
      return;
    }

    setSettling(true);
    try {
      const res = await apiFetch<MinigameRewardResponse>(
        "/api/minigames/reward",
        {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            gameId,
            runId: run.runId, inputs: run.inputs,
          }),
        }
      );

      if (current()) setSettlement({
        gameId,
        score: res.score,
        summary,
        awardedPoints: res.awardedPoints,
        dailyPointsEarned: res.dailyPointsEarned,
        dailyCap: res.dailyCap,
        bestScore: res.bestScore,
        isNewBest: res.isNewBest,
        prismCatAwarded: Boolean(res.prismCatAwarded),
        isGuest: false,
      });

      if (res.prismCatAwarded) {
        onUserUpdated(
          res.user,
          "미니게임 4종 올클리어! 전설 [오로라 프리즘냥(EX)]이 농장에 합류했습니다!"
        );
      } else if (res.awardedPoints > 0) {
        onUserUpdated(
          res.user,
          `${meta.titleKo} 완료 · +${res.awardedPoints}P 획득!`
        );
      } else {
        onUserUpdated(res.user);
      }
    } catch (err) {
      if (!current()) return;
      onNotify?.(
        err instanceof Error ? err.message : "미니게임 보상 정산 오류",
        "error"
      );
      setSettlement({
        gameId,
        score: clampedScore,
        summary,
        awardedPoints: 0,
        dailyPointsEarned,
        dailyCap: MINIGAME_DAILY_POINT_CAP,
        bestScore: bestScores[gameId] ?? 0,
        isNewBest: false,
        failed: true,
        prismCatAwarded: false,
        isGuest: false,
      });
    } finally {
      if (current()) setSettling(false);
    }
  }

  const activeMeta = activeGameId ? MINIGAME_BY_ID[activeGameId] : null;
  const dailyPct = Math.min(
    100,
    Math.round((dailyPointsEarned / MINIGAME_DAILY_POINT_CAP) * 100)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Unified Community & Arcade Sub-Navigation */}
      <div className="gp-toolbar">
        <div className="gp-segmented">
          <button
            type="button"
            className={`gp-seg-btn ${subView === "ARCADE" ? "active" : ""}`}
            onClick={() => setSubView("ARCADE")}
          >
            <Gamepad2 size={14} /> 미니게임 아케이드 ({clearedIds.length}/
            {minigames.length})
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${subView === "RANK" ? "active" : ""}`}
            onClick={() => { backToLobby(); setSubView("RANK"); }}
          >
            <Trophy size={14} /> 주간 전체 랭킹
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${subView === "GUILD" ? "active" : ""}`}
            onClick={() => { backToLobby(); setSubView("GUILD"); }}
          >
            <Shield size={14} /> 고양이 길드 ({guilds.length})
          </button>
        </div>
      </div>

      {/* 1. GUILD VIEW */}
      {subView === "GUILD" && (
        <MarketGuildSection
          mode="GUILD"
          user={user}
          catalogCats={catalogCats}
          backgrounds={backgrounds}
          shopItems={shopItems}
          guilds={guilds}
          onUserUpdated={onUserUpdated}
          onNotify={onNotify}
          onGuildsUpdated={onGuildsUpdated}
          onRequireAuth={onRequireAuth}
        />
      )}

      {/* 2. WEEKLY RANKING VIEW */}
      {subView === "RANK" && (
        <div
          className="gp-card"
          style={{ display: "flex", flexDirection: "column", gap: 18 }}
        >
          <div className="gp-section-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 style={{ fontSize: 21 }}>주간 커밋 명예의 전당</h2>
              <p className="gp-section-sub">
                매주 활발히 커밋한 집사와 길드에게 포인트 보상이 지급됩니다.
              </p>
            </div>

            <div className="gp-segmented">
              <button
                type="button"
                className={`gp-seg-btn ${rankTab === "PEOPLE" ? "active" : ""}`}
                onClick={() => setRankTab("PEOPLE")}
              >
                개인 집사 랭킹
              </button>
              <button
                type="button"
                className={`gp-seg-btn ${rankTab === "GUILD" ? "active" : ""}`}
                onClick={() => setRankTab("GUILD")}
              >
                길드 합산 랭킹
              </button>
            </div>
          </div>

          <div className="arch-podium-grid">
            {topFour.map((entry, idx) => (
              <div
                key={entry.id}
                className={`arch-card ${entry.rank === 1 ? "rank-1" : ""}`}
              >
                <div
                  className="arch-avatar-ring"
                  style={{ background: PODIUM_RINGS[idx % PODIUM_RINGS.length] }}
                >
                  <CatAvatar type={entry.catType} size={66} />
                </div>
                <span className="mention-chip" style={{ marginTop: 2 }}>
                  {entry.rank === 1 ? "1위 챔피언" : `${entry.rank}위`}
                </span>
                <div style={{ fontWeight: 800, fontSize: 15.5 }}>
                  {entry.name}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: "var(--deep-rose)",
                  }}
                >
                  주간 {entry.contributions.toLocaleString()} 커밋
                </div>
                <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                  {entry.subtext}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {activeRanks.map((row) => {
              const isMe =
                user &&
                rankTab === "PEOPLE" &&
                row.name.toLowerCase() === user.username.toLowerCase();
              return (
                <div
                  key={row.id}
                  className={`arch-rank-row ${isMe ? "is-me" : ""}`}
                >
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 14.5,
                      color:
                        row.rank <= 3 ? "var(--deep-rose)" : "var(--ink-muted)",
                    }}
                  >
                    #{row.rank}
                  </span>
                  <CatAvatar type={row.catType} size={42} animated={false} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                      {row.name} {isMe ? "(나)" : ""}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                      {row.subtext}
                    </div>
                  </div>
                  <span className="mention-chip">
                    {row.contributions.toLocaleString()} 커밋
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. MINIGAME ARCADE VIEW */}
      {subView === "ARCADE" && !activeMeta && (
        <div
          className="gp-card"
          style={{ display: "flex", flexDirection: "column", gap: 18 }}
        >
          <div className="gp-section-head" style={{ marginBottom: 0 }}>
            <div>
              <h2 style={{ fontSize: 21 }}>식빵냥 미니게임 아케이드</h2>
              <p className="gp-section-sub">
                원하는 게임을 골라 하루 최대 {MINIGAME_DAILY_POINT_CAP}P를 획득하세요! 4종을 모두 클리어하면 전설 [오로라 프리즘냥(EX)]이 찾아옵니다.
              </p>
            </div>
            <span className="mention-chip">
              올클리어 {clearedIds.length} / {minigames.length}
            </span>
          </div>

          {/* Daily Cap & Legendary Prism Unlock Banner */}
          <div className="arcade-status-grid">
            <div className="arcade-status-box">
              <div className="arcade-status-top">
                <span style={{ fontWeight: 800, fontSize: 13.5 }}>
                  오늘 아케이드 포인트
                </span>
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: 13.5,
                    color: "var(--deep-rose)",
                  }}
                >
                  {dailyPointsEarned.toLocaleString()} /{" "}
                  {MINIGAME_DAILY_POINT_CAP.toLocaleString()}P
                </span>
              </div>
              <div className="arcade-progress-bar">
                <div
                  className="arcade-progress-fill"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
                {!user
                  ? "비로그인 연습 모드 · GitHub 로그인 시 포인트가 적립됩니다 (매일 00:00 KST 초기화)"
                  : dailyPointsEarned >= MINIGAME_DAILY_POINT_CAP
                  ? "오늘 일일 포인트 상한을 모두 채웠어요! 자유롭게 최고 기록(BEST)에 도전해 보세요."
                  : "한 판당 점수에 비례해 최대 300P씩 지급됩니다 · 매일 00:00(KST) 초기화"}
              </div>
            </div>

            <div className="arcade-status-box prism-box">
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <CatAvatar type="NYAN_PRISM_CAT" size={56} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      flexWrap: "wrap",
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>오로라 프리즘냥 (EX)</strong>
                    {user?.prismRewardClaimed ? (
                      <span className="tier-pill tier-EX">획득 완료</span>
                    ) : (
                      <span className="tier-pill tier-A_PLUS">
                        {clearedIds.length}/{minigames.length} 클리어
                      </span>
                    )}
                  </div>
                  <p
                    style={{
                      fontSize: 12,
                      color: "var(--ink-secondary)",
                      marginTop: 4,
                      lineHeight: 1.45,
                    }}
                  >
                    {user?.prismRewardClaimed
                      ? "전설 오로라 프리즘냥이 이미 내 농장에 합류했습니다!"
                      : "4가지 미니게임을 각각 1회 이상 점수 획득 클리어하면 즉시 입양됩니다."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Representative Cat Picker for LoafBake & ChuruCatch */}
          {playerCatOptions.length > 1 && (
            <div className="arcade-cat-picker">
              <span className="arcade-cat-picker-label">
                출전 식빵냥 선택:
              </span>
              <div className="arcade-cat-chips">
                {playerCatOptions.slice(0, 8).map((cat) => {
                  const sp = CAT_BY_TYPE[cat.type];
                  const isSelected = activePlayerCatType === cat.type;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`arcade-cat-chip ${isSelected ? "active" : ""}`}
                      onClick={() => setSelectedCatId(cat.id)}
                    >
                      <CatAvatar type={cat.type} size={28} animated={false} />
                      <span>{sp?.nameKo ?? cat.type}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4-Game Selection Cards */}
          <div className="two-col-grid">
            {minigames.map((game) => {
              const cleared = clearedIds.includes(game.id);
              const best = bestScores[game.id] ?? 0;
              return (
                <div key={game.id} className="arcade-game-card">
                  <div className="arcade-game-head">
                    <span
                      className="arcade-game-badge"
                      style={{
                        background: `${game.accentColor}1c`,
                        color: "#3F2A2D",
                        borderColor: `${game.accentColor}55`,
                      }}
                    >
                      {game.badgeText}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {best > 0 && (
                        <span className="arcade-best-pill">
                          BEST {best.toLocaleString()}
                        </span>
                      )}
                      {cleared && (
                        <span
                          className="arcade-cleared-pill"
                          title="클리어 완료"
                        >
                          <CheckCircle2 size={13} /> 클리어
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="arcade-game-body">
                    <div className="arcade-game-mascot">
                      <CatAvatar
                        type={
                          game.id === "LOAF_BAKE" || game.id === "CHURU_CATCH"
                            ? activePlayerCatType
                            : game.featuredCatType
                        }
                        size={74}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="arcade-game-sub">{game.subtitleKo}</div>
                      <h3 className="arcade-game-title">{game.titleKo}</h3>
                      <p className="arcade-game-desc">{game.description}</p>
                    </div>
                  </div>

                  <div className="arcade-game-foot">
                    <span className="arcade-controls-hint">
                      조작: {game.controlsHint} · 최대 +{game.maxRewardPerPlay}P
                    </span>
                    <button
                      type="button"
                      className="btn-coral"
                      onClick={() => startGame(game.id)}
                    >
                      <Play size={14} /> 게임 시작
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ACTIVE MINIGAME RUNNER */}
      {subView === "ARCADE" && activeMeta && (
        <div
          className="gp-card"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="arcade-runner-header">
            <button
              type="button"
              className="btn-outline"
              onClick={backToLobby}
              style={{ padding: "7px 14px", fontSize: 13 }}
            >
              <ArrowLeft size={15} /> 게임 목록으로
            </button>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontWeight: 800, fontSize: 17 }}>
                {activeMeta.titleKo}
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                {activeMeta.controlsHint}
              </div>
            </div>
            <span className="mention-chip">
              최고 기록 {(bestScores[activeMeta.id] ?? 0).toLocaleString()}점
            </span>
          </div>

          {run && !settlement && !settling && (
            <>
              {activeMeta.id === "LOAF_BAKE" && (
                <LoafBakeGame
                  key={run.generation}
                  play={run}
                  playerCatType={activePlayerCatType}
                  onFinish={(sc, sum) =>
                    handleGameFinished("LOAF_BAKE", sc, sum)
                  }
                />
              )}
              {activeMeta.id === "CHURU_CATCH" && (
                <ChuruCatchGame
                  key={run.generation}
                  play={run}
                  playerCatType={activePlayerCatType}
                  onFinish={(sc, sum) =>
                    handleGameFinished("CHURU_CATCH", sc, sum)
                  }
                />
              )}
              {activeMeta.id === "TOWER_PET" && (
                <TowerPetGame
                  key={run.generation}
                  play={run}
                  catalogCats={catalogCats}
                  onFinish={(sc, sum) =>
                    handleGameFinished("TOWER_PET", sc, sum)
                  }
                />
              )}
              {activeMeta.id === "CARD_MATCH" && (
                <CardMatchGame
                  key={run.generation}
                  play={run}
                  catalogCats={catalogCats}
                  onFinish={(sc, sum) =>
                    handleGameFinished("CARD_MATCH", sc, sum)
                  }
                />
              )}
            </>
          )}

          {settling && (
            <div className="arcade-result-card">
              <CatAvatar type={activePlayerCatType} size={86} />
              <div style={{ fontWeight: 800, fontSize: 16 }}>
                점수와 포인트를 정산하고 있어요...
              </div>
            </div>
          )}

          {settlement && !settling && (
            <div className="arcade-result-card">
              <CatAvatar
                type={
                  settlement.prismCatAwarded
                    ? "NYAN_PRISM_CAT"
                    : activePlayerCatType
                }
                size={96}
              />

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <span className="mention-chip">{activeMeta.titleKo} 완료</span>
                {settlement.isNewBest && (
                  <span className="tier-pill tier-EX">
                    <Sparkles size={12} /> NEW BEST!
                  </span>
                )}
              </div>

              <div className="arcade-result-score">
                {settlement.score.toLocaleString()}
                <span>점</span>
              </div>

              <p style={{ fontSize: 13.5, color: "var(--ink-secondary)", fontWeight: 700 }}>
                {settlement.summary}
              </p>

              {settlement.prismCatAwarded && (
                <div className="arcade-prism-toast">
                  <Sparkles size={16} /> 4종 올클리어 달성! 전설{" "}
                  <strong>오로라 프리즘냥(EX)</strong>이 내 농장에 입양되었습니다!
                </div>
              )}

              {settlement.failed ? (
                <div role="alert">정산을 확인하지 못했습니다. <button type="button" onClick={() => handleGameFinished(settlement.gameId,settlement.score,settlement.summary)}>정산 다시 시도</button></div>
              ) : settlement.isGuest ? (
                <div className="arcade-reward-pill is-guest">
                  <span>GitHub 로그인 후 플레이하면 판당 최대 300P가 적립됩니다!</span>
                  <button
                    type="button"
                    className="btn-coral"
                    onClick={onRequireAuth}
                  >
                    GitHub 로그인하기
                  </button>
                </div>
              ) : settlement.awardedPoints > 0 ? (
                <div className="arcade-reward-pill">
                  <strong>+{settlement.awardedPoints.toLocaleString()}P 획득!</strong>
                  <span>
                    (오늘 누적 {settlement.dailyPointsEarned.toLocaleString()} /{" "}
                    {settlement.dailyCap.toLocaleString()}P)
                  </span>
                </div>
              ) : settlement.score <= 0 ? (
                <div className="arcade-reward-pill is-muted">
                  점수를 획득하면 포인트가 지급됩니다. 다시 도전해 보세요!
                </div>
              ) : (
                <div className="arcade-reward-pill is-muted">
                  오늘 일일 포인트 상한({settlement.dailyCap}P)을 모두 달성해 연습 모드로 기록만 갱신되었습니다.
                </div>
              )}

              <div className="arcade-result-actions">
                <button
                  type="button"
                  className="btn-coral"
                  onClick={() => startGame(activeMeta.id)}
                >
                  <RotateCcw size={15} /> 다시 하기
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={backToLobby}
                >
                  다른 게임 고르기
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
