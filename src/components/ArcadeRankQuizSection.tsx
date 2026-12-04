import React, { useEffect, useState } from "react";
import { Gamepad2, Power, BrainCircuit, CheckCircle2 } from "lucide-react";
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

export function ArcadeRankQuizSection({
  user,
  rankingsUser,
  rankingsGuild,
  quizzes,
  onUserUpdated,
  onRequireAuth,
}: Props) {
  const [rankTab, setRankTab] = useState<"PEOPLE" | "GUILD">("PEOPLE");
  const [poweredOff, setPoweredOff] = useState(false);
  const [joystickTilt, setJoystickTilt] = useState<-1 | 0 | 1>(0);
  const [quizFeedback, setQuizFeedback] = useState<
    Record<string, { correct: boolean; explanation: string; awarded: number }>
  >({});
  const [busyQuiz, setBusyQuiz] = useState<string>("");

  // Keyboard ArrowLeft / ArrowRight switches arcade ranking tabs just like GitAnimals arcade SVG!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        setJoystickTilt(-1);
        setRankTab("PEOPLE");
      } else if (e.key === "ArrowRight") {
        setJoystickTilt(1);
        setRankTab("GUILD");
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        setJoystickTilt(0);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const activeRanks =
    rankTab === "PEOPLE" ? rankingsUser.ranks : rankingsGuild.ranks;
  const topThree = activeRanks.slice(0, 3);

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
          "4문제를 모두 정복해 전설 등급 [오로라 프리즘냥(EX)]이 농장에 합류했습니다!! 🌈🐾"
        );
      } else if (res.awardedPoints > 0) {
        onUserUpdated(
          res.user,
          `정답입니다! +${res.awardedPoints}P를 획득했습니다.`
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
      {/* Twilight Tactile Arcade Cabinet Ranking */}
      <div
        style={{
          borderRadius: 24,
          padding: "28px 24px 22px",
          background: "linear-gradient(180deg, #2b1240 0%, #190922 100%)",
          border: "2px solid #b26bf5",
          boxShadow: "0 18px 40px rgba(25, 9, 34, 0.25)",
          color: "#f8f7f2",
        }}
      >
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
            <span
              className="tier-pill"
              style={{ background: "#ffe747", color: "#1d1d1c", marginBottom: 6 }}
            >
              WEEKLY ARCADE RANKING · UP TO 10,000P
            </span>
            <h2 style={{ fontSize: 30, color: "#ffffff" }}>
              주간 커밋 고양이 아케이드 랭킹
            </h2>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className={rankTab === "PEOPLE" ? "btn-lilac" : "btn-outline"}
              onClick={() => setRankTab("PEOPLE")}
            >
              🐾 개인 집사 랭킹 (People)
            </button>
            <button
              className={rankTab === "GUILD" ? "btn-lilac" : "btn-outline"}
              onClick={() => setRankTab("GUILD")}
            >
              🏰 길드 랭킹 (Guild)
            </button>
          </div>
        </div>

        {/* CRT / Twilight Screen Bezel */}
        <div
          style={{
            borderRadius: 18,
            border: "4px solid #41236b",
            background: poweredOff
              ? "#09040e"
              : "radial-gradient(circle at 50% 0%, #371952 0%, #14081c 100%)",
            minHeight: 340,
            padding: 24,
            transition: "all 0.22s ease",
            position: "relative",
          }}
        >
          {poweredOff ? (
            <div
              style={{
                height: 290,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "#58df8c",
                fontFamily: "monospace",
                fontSize: 22,
                gap: 8,
              }}
            >
              <div>meow... arcade standby mode</div>
              <div style={{ fontSize: 13, color: "#dab2ff" }}>
                아래 초록색 POWER 버튼을 눌러 화면을 켜세요
              </div>
            </div>
          ) : (
            <>
              {/* Top 3 Crown Podium */}
              {topThree.length >= 2 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "flex-end",
                    gap: 18,
                    marginBottom: 26,
                    flexWrap: "wrap",
                  }}
                >
                  {[topThree[1], topThree[0], topThree[2]]
                    .filter(Boolean)
                    .map((entry) => {
                      const podiumHeight =
                        entry.rank === 1 ? 110 : entry.rank === 2 ? 84 : 68;
                      const crownColor =
                        entry.rank === 1
                          ? "#ffe747"
                          : entry.rank === 2
                          ? "#4ad5e8"
                          : "#ff9147";

                      return (
                        <div
                          key={entry.id}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            width: 155,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 800,
                              color: crownColor,
                              marginBottom: 2,
                            }}
                          >
                            👑 {entry.rank}위
                          </div>
                          <CatAvatar type={entry.catType} size={64} />
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              marginTop: 4,
                              textAlign: "center",
                            }}
                          >
                            {entry.name}
                          </div>
                          <div style={{ fontSize: 12, color: "#dab2ff" }}>
                            주간 {entry.contributions} 커밋
                          </div>
                          <div
                            style={{
                              marginTop: 8,
                              width: "100%",
                              height: podiumHeight,
                              borderRadius: "12px 12px 6px 6px",
                              background: `linear-gradient(180deg, ${crownColor}cc 0%, rgba(178,107,245,0.18) 100%)`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 32,
                              fontWeight: 800,
                              color: "#190922",
                            }}
                          >
                            {entry.rank}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Ranking Table */}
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
                        gridTemplateColumns: "52px 52px 1fr auto",
                        alignItems: "center",
                        gap: 12,
                        padding: "10px 16px",
                        borderRadius: 12,
                        background: isMe
                          ? "linear-gradient(90deg, rgba(178,107,245,0.38), rgba(255,145,71,0.28))"
                          : "rgba(255, 255, 255, 0.06)",
                        border: isMe
                          ? "1px solid #ffe747"
                          : "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: 16,
                          color: row.rank <= 3 ? "#ffe747" : "#dab2ff",
                        }}
                      >
                        #{row.rank}
                      </span>
                      <CatAvatar type={row.catType} size={42} animated={false} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>
                          {row.name} {isMe ? "(나)" : ""}
                        </div>
                        <div style={{ fontSize: 12, color: "rgba(248,247,242,0.68)" }}>
                          {row.subtext}
                        </div>
                      </div>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: 15,
                          color: "#58df8c",
                        }}
                      >
                        {row.contributions.toLocaleString()} 커밋
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Arcade Control Deck (Joystick + Tactile Buttons) */}
        <div
          style={{
            marginTop: 16,
            padding: "12px 18px",
            borderRadius: 14,
            background: "rgba(255,255,255,0.06)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                padding: "6px 12px",
                borderRadius: 999,
                background: "#ffe747",
                color: "#1d1d1c",
                fontWeight: 800,
                fontSize: 12.5,
                transform: `rotate(${joystickTilt * 10}deg)`,
                transition: "transform 0.12s ease",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Gamepad2 size={15} /> 조이스틱 (← People / Guild → 방향키 지원)
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => setPoweredOff((p) => !p)}
              style={{
                background: "#58df8c",
                color: "#190922",
                border: "none",
                borderRadius: 10,
                padding: "8px 14px",
                fontWeight: 800,
                fontSize: 12.5,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Power size={14} /> POWER
            </button>
            <button
              onClick={() =>
                setRankTab((t) => (t === "PEOPLE" ? "GUILD" : "PEOPLE"))
              }
              style={{
                background: "#f788d2",
                color: "#190922",
                border: "none",
                borderRadius: 10,
                padding: "8px 14px",
                fontWeight: 800,
                fontSize: 12.5,
                cursor: "pointer",
              }}
            >
              MODE A/B
            </button>
          </div>
        </div>
      </div>

      {/* Daily Dev OX Quiz Section */}
      <div className="pf-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 16,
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
              <BrainCircuit size={24} color="#8200db" style={{ flexShrink: 0 }} />
              <span>개발 집사 OX 퀴즈 챌린지</span>
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
              문제를 맞히면 즉시 커밋 포인트를 획득하며, <strong>4문제를 모두 통과하면 0% 전설 등급 [오로라 프리즘냥(EX)]</strong>이 특별 지급됩니다!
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
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-deep-violet)" }}>
                    보상 +{q.prize}P
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: 14.5, fontWeight: 600, flex: 1 }}>
                  Q. {q.problem}
                </p>

                {solved ? (
                  <div
                    style={{
                      padding: "9px 12px",
                      borderRadius: 10,
                      background: "var(--color-mint-wash)",
                      color: "var(--color-forest-green)",
                      fontSize: 13,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <CheckCircle2 size={16} /> 해결 완료 (+{q.prize}P 획득)
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      className="btn-ink"
                      style={{ flex: 1 }}
                      disabled={busyQuiz === q.id}
                      onClick={() => answerQuiz(q.id, "YES")}
                    >
                      ⭕ YES (맞다)
                    </button>
                    <button
                      className="btn-outline"
                      style={{ flex: 1 }}
                      disabled={busyQuiz === q.id}
                      onClick={() => answerQuiz(q.id, "NO")}
                    >
                      ❌ NO (아니다)
                    </button>
                  </div>
                )}

                {fb && (
                  <div
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: "#ffffff",
                      border: `1px solid ${
                        fb.correct
                          ? "var(--color-mint-green)"
                          : "var(--color-coral-red)"
                      }`,
                      fontSize: 12.5,
                      color: "var(--color-charcoal-stone)",
                    }}
                  >
                    <strong>{fb.correct ? "정답! " : "아쉬워요! "}</strong>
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
