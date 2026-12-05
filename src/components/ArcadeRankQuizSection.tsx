import React, { useState } from "react";
import { BrainCircuit, CheckCircle2, Trophy } from "lucide-react";
import { DevQuizQuestion } from "../../shared/cats";
import { RankPayload, UserProfile, apiFetch } from "../types";
import { CatAvatar } from "./CatAvatar";

interface Props {
  user: UserProfile | null;
  rankingsUser: RankPayload;
  rankingsGuild: RankPayload;
  quizzes: Omit<DevQuizQuestion, "expectedAnswer">[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onRequireAuth: () => void;
}

const ARCH_RING_COLORS = ["#FFE3D6", "#DDF3FF", "#FFF3C4", "#E6FCE0"];

export function ArcadeRankQuizSection({
  user,
  rankingsUser,
  rankingsGuild,
  quizzes,
  onUserUpdated,
  onRequireAuth,
}: Props) {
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
          "와아!! 4문제 올클리어로 전설 [오로라 프리즘냥(EX)]이 놀이터에 찾아왔어요!! 🌈🐾"
        );
      } else if (res.awardedPoints > 0) {
        onUserUpdated(
          res.user,
          `정답이에요! +${res.awardedPoints}P 츄르 포인트 획득!`
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "퀴즈 제출 오류");
    } finally {
      setBusyQuiz("");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* "Meet Our Groomers" Soft Blush Arch Ranking Section */}
      <div className="blush-feature-box" style={{ marginBottom: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--coral-main)" }}>
          Weekly Best Cat Butlers · 최대 10,000P 보상!
        </div>
        <h2 style={{ fontSize: 32, marginTop: 4 }}>
          <Trophy
            size={26}
            color="#ff6b4a"
            style={{ verticalAlign: "middle", marginRight: 8 }}
          />
          이번 주 명예의 집사 & 길드 랭킹
        </h2>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 10,
            margin: "16px 0 24px",
          }}
        >
          <button
            className={rankTab === "PEOPLE" ? "btn-coral" : "btn-outline"}
            onClick={() => setRankTab("PEOPLE")}
          >
            🐾 개인 집사 랭킹
          </button>
          <button
            className={rankTab === "GUILD" ? "btn-coral" : "btn-outline"}
            onClick={() => setRankTab("GUILD")}
          >
            🏰 길드 라운지 랭킹
          </button>
        </div>

        {/* Top 4 Arch Portrait Cards (Exact Image 1 Groomer Arch Style) */}
        <div className="arch-podium-grid" style={{ marginBottom: 24 }}>
          {topFour.map((entry, idx) => (
            <div key={entry.id} className="arch-card">
              <div
                className="arch-avatar-ring"
                style={{
                  background: ARCH_RING_COLORS[idx % ARCH_RING_COLORS.length],
                }}
              >
                <CatAvatar type={entry.catType} size={76} />
              </div>
              <span
                className="mention-chip"
                style={{ marginTop: 4, padding: "2px 10px", fontSize: 11.5 }}
              >
                {entry.rank === 1 ? "👑 1위 챔피언" : `${entry.rank}위`}
              </span>
              <div style={{ fontWeight: 900, fontSize: 16, marginTop: 2 }}>
                {entry.name}
              </div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "var(--coral-main)" }}>
                주간 {entry.contributions.toLocaleString()} 커밋
              </div>
              <div style={{ fontSize: 11.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
                {entry.subtext}
              </div>
            </div>
          ))}
        </div>

        {/* Full Leaderboard List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, textAlign: "left" }}>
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
                  gridTemplateColumns: "52px 54px 1fr auto",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 18px",
                  borderRadius: 20,
                  background: isMe ? "#fff0ea" : "#ffffff",
                  border: isMe ? "2px solid #ff6b4a" : "1.5px solid #ffe5d8",
                }}
              >
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: 16,
                    color: row.rank <= 3 ? "var(--coral-main)" : "var(--muted-cocoa)",
                  }}
                >
                  #{row.rank}
                </span>
                <CatAvatar type={row.catType} size={46} animated={false} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {row.name} {isMe ? " (나 ♥)" : ""}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted-cocoa)", fontWeight: 600 }}>
                    {row.subtext}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: 900,
                    fontSize: 14.5,
                    color: "#65b817",
                    background: "#eefbe0",
                    padding: "5px 12px",
                    borderRadius: 999,
                  }}
                >
                  {row.contributions.toLocaleString()} 커밋
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cute Daily Dev OX Quiz Section */}
      <div className="pf-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <div>
            <h2
              style={{
                fontSize: 26,
                display: "flex",
                alignItems: "center",
                gap: 9,
              }}
            >
              <BrainCircuit size={24} color="#ff6b4a" style={{ flexShrink: 0 }} />
              <span>말랑 냥이 개발 OX 퀴즈</span>
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted-cocoa)", fontWeight: 600 }}>
              4문제를 모두 맞히면 0% 전설 등급 <strong>[오로라 프리즘냥(EX)]</strong>이 선물로 찾아와요!
            </p>
          </div>
          <span className="mention-chip">
            달성도: {user?.solvedQuizIds.length ?? 0} / {quizzes.length} 완료
          </span>
        </div>

        <div className="two-col-grid">
          {quizzes.map((q) => {
            const solved = user?.solvedQuizIds.includes(q.id) ?? false;
            const fb = quizFeedback[q.id];

            return (
              <div
                key={q.id}
                className="pf-card linen"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="tier-pill tier-A_PLUS">
                    {q.category} · {q.level}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 900, color: "var(--coral-main)" }}>
                    보상 +{q.prize}P
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, flex: 1 }}>
                  Q. {q.problem}
                </p>

                {solved ? (
                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: 999,
                      background: "#e9fad8",
                      color: "#5aa812",
                      fontSize: 13,
                      fontWeight: 800,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <CheckCircle2 size={16} /> 정답 완료! (+{q.prize}P 획득)
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      className="btn-lime"
                      style={{ flex: 1 }}
                      disabled={busyQuiz === q.id}
                      onClick={() => answerQuiz(q.id, "YES")}
                    >
                      ⭕ 맞아요 (YES)
                    </button>
                    <button
                      className="btn-coral"
                      style={{ flex: 1 }}
                      disabled={busyQuiz === q.id}
                      onClick={() => answerQuiz(q.id, "NO")}
                    >
                      ❌ 아니에요 (NO)
                    </button>
                  </div>
                )}

                {fb && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      background: "#ffffff",
                      border: `2px solid ${fb.correct ? "#9be141" : "#ff8b70"}`,
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <strong>{fb.correct ? "딩동댕! " : "앗, 힌트! "}</strong>
                    {fb.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
