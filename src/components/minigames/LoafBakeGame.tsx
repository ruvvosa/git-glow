import React, { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Heart, Sparkles } from "lucide-react";
import { CatAvatar } from "../CatAvatar";

interface Props {
  playerCatType: string;
  onFinish: (score: number, summary: string) => void;
}

const MAX_ROUNDS = 12;
const INITIAL_HEARTS = 3;
const PERFECT_MIN = 43;
const PERFECT_MAX = 57;
const GOOD_MIN = 29;
const GOOD_MAX = 71;

export function LoafBakeGame({ playerCatType, onFinish }: Props) {
  const [round, setRound] = useState(1);
  const [hearts, setHearts] = useState(INITIAL_HEARTS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [cursor, setCursor] = useState(14);
  const [feedback, setFeedback] = useState<{
    grade: "PERFECT" | "GOOD" | "MISS" | "READY";
    label: string;
  }>({
    grade: "READY",
    label: "온도 바늘이 황금 구간(가운데)에 들어오면 터치하세요!",
  });

  const cursorRef = useRef(14);
  const dirRef = useRef<1 | -1>(1);
  const roundRef = useRef(1);
  const heartsRef = useRef(INITIAL_HEARTS);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const perfectRef = useRef(0);
  const finishedRef = useRef(false);
  const cooldownUntilRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Speed gently scales with round & combo (units/sec across 0..100)
      const speed = 92 + (roundRef.current - 1) * 9 + Math.min(40, comboRef.current * 6);
      let next = cursorRef.current + dirRef.current * speed * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursor(next);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const triggerBake = useCallback(() => {
    if (finishedRef.current) return;
    const now = performance.now();
    if (now < cooldownUntilRef.current) return;
    cooldownUntilRef.current = now + 220;

    const pos = cursorRef.current;
    let nextScore = scoreRef.current;
    let nextCombo = comboRef.current;
    let nextHearts = heartsRef.current;
    let nextPerfect = perfectRef.current;

    if (pos >= PERFECT_MIN && pos <= PERFECT_MAX) {
      nextCombo += 1;
      nextPerfect += 1;
      const gained = 115 + Math.min(45, (nextCombo - 1) * 9);
      nextScore += gained;
      setFeedback({
        grade: "PERFECT",
        label: `노릇노릇 황금 식빵! +${gained}점 (${nextCombo}콤보)`,
      });
    } else if (pos >= GOOD_MIN && pos <= GOOD_MAX) {
      nextCombo = 0;
      const gained = 65;
      nextScore += gained;
      setFeedback({
        grade: "GOOD",
        label: `따끈하게 잘 구워졌어요! +${gained}점`,
      });
    } else {
      nextCombo = 0;
      nextHearts = Math.max(0, nextHearts - 1);
      setFeedback({
        grade: "MISS",
        label: pos < GOOD_MIN ? "반죽이 덜 익었어요! (하트 -1)" : "앗, 식빵이 살짝 탔어요! (하트 -1)",
      });
    }

    scoreRef.current = nextScore;
    comboRef.current = nextCombo;
    heartsRef.current = nextHearts;
    perfectRef.current = nextPerfect;

    setScore(nextScore);
    setCombo(nextCombo);
    setHearts(nextHearts);
    setPerfectCount(nextPerfect);

    if (nextHearts <= 0 || roundRef.current >= MAX_ROUNDS) {
      finishedRef.current = true;
      const clamped = Math.min(1500, nextScore);
      setTimeout(() => {
        onFinish(
          clamped,
          `총 ${roundRef.current}라운드 · 황금 퍼펙트 ${nextPerfect}회 달성`
        );
      }, 360);
      return;
    }

    const nextRound = roundRef.current + 1;
    roundRef.current = nextRound;
    setRound(nextRound);
    // Start next round from alternating side so consecutive taps stay fair
    cursorRef.current = nextRound % 2 === 0 ? 88 : 12;
    dirRef.current = nextRound % 2 === 0 ? -1 : 1;
  }, [onFinish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        triggerBake();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerBake]);

  const ovenTint =
    feedback.grade === "PERFECT"
      ? "#FEF3C7"
      : feedback.grade === "GOOD"
      ? "#FFF7ED"
      : feedback.grade === "MISS"
      ? "#FEE2E2"
      : "#FFFDF9";

  return (
    <div className="mg-stage-wrap">
      <div className="mg-hud-row">
        <span className="mg-hud-pill">
          라운드 <strong>{round}/{MAX_ROUNDS}</strong>
        </span>
        <span className="mg-hud-pill">
          점수 <strong>{score.toLocaleString()}</strong>
        </span>
        <span className="mg-hud-pill">
          콤보 <strong>×{combo}</strong>
        </span>
        <span className="mg-hud-pill mg-hearts" aria-label={`남은 하트 ${hearts}개`}>
          {Array.from({ length: INITIAL_HEARTS }).map((_, idx) => (
            <Heart
              key={idx}
              size={15}
              fill={idx < hearts ? "#EF4444" : "none"}
              color={idx < hearts ? "#EF4444" : "#D6C4C1"}
            />
          ))}
        </span>
      </div>

      <div
        className={`mg-oven-chamber grade-${feedback.grade.toLowerCase()}`}
        style={{ background: ovenTint }}
        onPointerDown={(e) => {
          e.preventDefault();
          triggerBake();
        }}
        role="button"
        tabIndex={0}
        aria-label="식빵 오븐 터치 영역"
      >
        <div className="mg-oven-badge">
          <Flame size={14} /> 화덕 오븐 · 퍼펙트 {perfectCount}회
        </div>

        <div className="mg-oven-cat">
          <CatAvatar type={playerCatType} size={112} />
        </div>

        <div className={`mg-feedback-banner is-${feedback.grade.toLowerCase()}`}>
          {feedback.grade === "PERFECT" && <Sparkles size={14} />}
          <span>{feedback.label}</span>
        </div>

        <div className="mg-gauge-track" aria-hidden="true">
          <div
            className="mg-gauge-good"
            style={{
              left: `${GOOD_MIN}%`,
              width: `${GOOD_MAX - GOOD_MIN}%`,
            }}
          />
          <div
            className="mg-gauge-perfect"
            style={{
              left: `${PERFECT_MIN}%`,
              width: `${PERFECT_MAX - PERFECT_MIN}%`,
            }}
          />
          <div
            className="mg-gauge-needle"
            style={{ left: `${cursor}%` }}
          />
        </div>

        <div className="mg-gauge-labels">
          <span>덜 익음</span>
          <span style={{ color: "#D97706", fontWeight: 800 }}>황금 식빵존 (PERFECT)</span>
          <span>너무 탐</span>
        </div>
      </div>

      <button
        type="button"
        className="btn-coral mg-primary-action"
        onPointerDown={(e) => {
          e.preventDefault();
          triggerBake();
        }}
      >
        🍞 지금 식빵 꺼내기! (터치 / Space)
      </button>
    </div>
  );
}
