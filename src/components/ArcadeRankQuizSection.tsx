import React, { useState } from "react";
import { BrainCircuit, CheckCircle2, Shield, Trophy } from "lucide-react";
import {
  CatSpecies,
  DevQuizQuestion,
  FarmBackground,
  ShopItem,
} from "../../shared/cats";
import {
  AuctionProduct,
  CatGuild,
  RankPayload,
  UserProfile,
  apiFetch,
} from "../types";
import { CatAvatar } from "./CatAvatar";
import { MarketGuildSection } from "./MarketGuildSection";

interface Props {
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  backgrounds: FarmBackground[];
  shopItems: ShopItem[];
  auctions: AuctionProduct[];
  guilds: CatGuild[];
  rankingsUser: RankPayload;
  rankingsGuild: RankPayload;
  quizzes: Omit<DevQuizQuestion, "expectedAnswer">[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onGuildsUpdated: (guilds: CatGuild[]) => void;
  onRequireAuth: () => void;
}

const PODIUM_RINGS = ["#FFEAE9", "#FFF1E8", "#FFE4E5", "#FFF7F5"];

export function ArcadeRankQuizSection({
  user,
  catalogCats,
  backgrounds,
  shopItems,
  auctions,
  guilds,
  rankingsUser,
  rankingsGuild,
  quizzes,
  onUserUpdated,
  onNotify,
  onGuildsUpdated,
  onRequireAuth,
}: Props) {
  const [subView, setSubView] = useState<"QUIZ" | "RANK" | "GUILD">("QUIZ");
  const [rankTab, setRankTab] = useState<"PEOPLE" | "GUILD">("PEOPLE");
  const [quizFeedback, setQuizFeedback] = useState<
    Record<string, { correct: boolean; explanation: string; awarded: number }>
  >({});
  const [busyQuiz, setBusyQuiz] = useState<string>("");

  const activeRanks =
    rankTab === "PEOPLE" ? rankingsUser.ranks : rankingsGuild.ranks;
  const topFour = activeRanks.slice(0, 4);

  async function answerQuiz(quizId: string, answer: "YES" | "NO") {
    if (!user) return onRequireAuth();
    setBusyQuiz(quizId);
    try {
      const res = await apiFetch<{
        correct: boolean;
        awardedPoints: number;
        explanation: string;
        prismCatAwarded: { id: string } | null;
        user: UserProfile;
      }>(`/api/quizs/${quizId}/answer`, {
        method: "POST",
        body: JSON.stringify({ username: user.username, answer }),
      });

      setQuizFeedback((prev) => ({
        ...prev,
        [quizId]: {
          correct: res.correct,
          explanation: res.explanation,
          awarded: res.awardedPoints,
        },
      }));

      if (res.prismCatAwarded) {
        onUserUpdated(
          res.user,
          "4문제 올클리어 달성! 전설 [오로라 프리즘냥(EX)]이 합류했습니다!"
        );
      } else if (res.awardedPoints > 0) {
        onUserUpdated(res.user, `정답입니다 · +${res.awardedPoints}P 획득!`);
      }
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "퀴즈 제출 오류",
        "error"
      );
    } finally {
      setBusyQuiz("");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Unified Community Sub-Navigation */}
      <div className="gp-toolbar">
        <div className="gp-segmented">
          <button
            type="button"
            className={`gp-seg-btn ${subView === "QUIZ" ? "active" : ""}`}
            onClick={() => setSubView("QUIZ")}
          >
            <BrainCircuit size={14} /> 개발 OX 퀴즈 ({user?.solvedQuizIds.length ?? 0}/{quizzes.length})
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${subView === "RANK" ? "active" : ""}`}
            onClick={() => setSubView("RANK")}
          >
            <Trophy size={14} /> 주간 전체 랭킹
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${subView === "GUILD" ? "active" : ""}`}
            onClick={() => setSubView("GUILD")}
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
          initialAuctions={auctions}
          guilds={guilds}
          onUserUpdated={onUserUpdated}
          onNotify={onNotify}
          onGuildsUpdated={onGuildsUpdated}
          onRequireAuth={onRequireAuth}
        />
      )}

      {/* 2. WEEKLY RANKING VIEW */}
      {subView === "RANK" && (
        <div className="gp-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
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
                <div style={{ fontWeight: 800, fontSize: 15.5 }}>{entry.name}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "var(--deep-rose)" }}>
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
                  style={{
                    display: "grid",
                    gridTemplateColumns: "48px 50px 1fr auto",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 16px",
                    borderRadius: 14,
                    background: isMe ? "var(--bg-soft-rose)" : "var(--bg-tint)",
                    border: `1px solid ${
                      isMe ? "var(--deep-rose)" : "var(--border-subtle)"
                    }`,
                  }}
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

      {/* 3. DEV OX QUIZ VIEW */}
      {subView === "QUIZ" && (
        <div className="gp-card">
          <div className="gp-section-head">
            <div>
              <h2 style={{ fontSize: 21 }}>개발자 OX 상식 퀴즈</h2>
              <p className="gp-section-sub">
                4문제를 모두 맞히면 0% 전설 등급 [오로라 프리즘냥(EX)]이 즉시 놀이터로 찾아옵니다.
              </p>
            </div>
            <span className="mention-chip">
              진행도: {user?.solvedQuizIds.length ?? 0} / {quizzes.length} 완료
            </span>
          </div>

          <div className="two-col-grid">
            {quizzes.map((q) => {
              const solved = user?.solvedQuizIds.includes(q.id) ?? false;
              const fb = quizFeedback[q.id];

              return (
                <div
                  key={q.id}
                  className="gp-card tinted"
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="tier-pill tier-A_PLUS">
                      {q.category} · {q.level}
                    </span>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: "var(--deep-rose)" }}>
                      +{q.prize}P
                    </span>
                  </div>

                  <p style={{ fontSize: 14, fontWeight: 700, flex: 1, lineHeight: 1.55 }}>
                    Q. {q.problem}
                  </p>

                  {solved ? (
                    <div
                      style={{
                        padding: "9px 14px",
                        borderRadius: 999,
                        background: "var(--bg-soft-peach)",
                        color: "var(--deep-rose)",
                        fontSize: 12.5,
                        fontWeight: 800,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={15} /> 정답 완료 (+{q.prize}P 획득)
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn-lime"
                        style={{ flex: 1 }}
                        disabled={busyQuiz === q.id}
                        onClick={() => answerQuiz(q.id, "YES")}
                      >
                        O 맞아요 (YES)
                      </button>
                      <button
                        type="button"
                        className="btn-coral"
                        style={{ flex: 1 }}
                        disabled={busyQuiz === q.id}
                        onClick={() => answerQuiz(q.id, "NO")}
                      >
                        X 아니에요 (NO)
                      </button>
                    </div>
                  )}

                  {fb && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background: "#ffffff",
                        border: `1.5px solid ${
                          fb.correct ? "var(--peach-fuzz)" : "var(--coral-rose)"
                        }`,
                        fontSize: 12.5,
                        color: "var(--ink-secondary)",
                      }}
                    >
                      <strong style={{ color: "var(--deep-rose)" }}>
                        {fb.correct ? "정답! " : "해설: "}
                      </strong>
                      {fb.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
