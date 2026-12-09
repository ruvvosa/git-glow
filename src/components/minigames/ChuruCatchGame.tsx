import React, { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { CatAvatar } from "../CatAvatar";

interface Props {
  playerCatType: string;
  onFinish: (score: number, summary: string) => void;
}

type DropKind = "CHURU" | "SALMON" | "GOLD_CAN" | "BUG";

interface FallingItem {
  id: number;
  kind: DropKind;
  x: number; // 8 .. 92 (%)
  y: number; // 0 .. 105 (%)
  speed: number; // % per sec
}

interface PopFloat {
  id: number;
  x: number;
  text: string;
  positive: boolean;
}

const GAME_SECONDS = 30;

const ITEM_META: Record<
  DropKind,
  { emoji: string; label: string; delta: number }
> = {
  CHURU: { emoji: "🍥", label: "캣닢 츄르", delta: 55 },
  SALMON: { emoji: "🍣", label: "생연어", delta: 95 },
  GOLD_CAN: { emoji: "🥫", label: "황금 참치캔", delta: 155 },
  BUG: { emoji: "🐞", label: "프로덕션 버그", delta: -95 },
};

export function ChuruCatchGame({ playerCatType, onFinish }: Props) {
  const [catX, setCatX] = useState(50);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [bugHits, setBugHits] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [floats, setFloats] = useState<PopFloat[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const catXRef = useRef(50);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const caughtRef = useRef(0);
  const bugRef = useRef(0);
  const itemsRef = useRef<FallingItem[]>([]);
  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const nextIdRef = useRef(1);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = true;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    const startTs = performance.now();
    let lastTs = startTs;
    let spawnTimer = 0.25;

    const pushFloat = (x: number, text: string, positive: boolean) => {
      const fid = nextIdRef.current++;
      setFloats((prev) => [...prev.slice(-5), { id: fid, x, text, positive }]);
      setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== fid));
      }, 650);
    };

    const loop = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const elapsed = (now - startTs) / 1000;
      const remain = Math.max(0, GAME_SECONDS - elapsed);
      setTimeLeft(Math.ceil(remain));

      if (remain <= 0) {
        finishedRef.current = true;
        const finalScore = Math.min(1600, Math.max(0, scoreRef.current));
        onFinishRef.current(
          finalScore,
          `간식 ${caughtRef.current}개 캐치 · 버그 충돌 ${bugRef.current}회`
        );
        return;
      }

      // Keyboard movement
      if (keysRef.current.left !== keysRef.current.right) {
        const dir = keysRef.current.left ? -1 : 1;
        const nx = Math.max(9, Math.min(91, catXRef.current + dir * 78 * dt));
        catXRef.current = nx;
        setCatX(nx);
      }

      // Spawn falling snacks & bugs
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const difficulty = 1 + elapsed / 24;
        spawnTimer = Math.max(0.24, (0.48 - elapsed * 0.006) * (0.85 + Math.random() * 0.3));

        const r = Math.random();
        const kind: DropKind =
          r < 0.22
            ? "BUG"
            : r < 0.34
            ? "GOLD_CAN"
            : r < 0.62
            ? "SALMON"
            : "CHURU";

        itemsRef.current.push({
          id: nextIdRef.current++,
          kind,
          x: 9 + Math.random() * 82,
          y: -4,
          speed: (36 + Math.random() * 20) * difficulty,
        });
      }

      // Update positions & check catch hitbox
      const survivor: FallingItem[] = [];
      for (const item of itemsRef.current) {
        const ny = item.y + item.speed * dt;
        const inCatchBand = ny >= 75 && ny <= 92;
        const hitX = Math.abs(item.x - catXRef.current) <= 12.5;

        if (inCatchBand && hitX) {
          const meta = ITEM_META[item.kind];
          if (item.kind === "BUG") {
            comboRef.current = 0;
            bugRef.current += 1;
            scoreRef.current = Math.max(0, scoreRef.current + meta.delta);
            setCombo(0);
            setBugHits(bugRef.current);
            setScore(scoreRef.current);
            pushFloat(item.x, `${meta.delta}`, false);
          } else {
            comboRef.current += 1;
            caughtRef.current += 1;
            const bonus = Math.min(35, (comboRef.current - 1) * 5);
            const gained = meta.delta + bonus;
            scoreRef.current += gained;
            setCombo(comboRef.current);
            setCaughtCount(caughtRef.current);
            setScore(scoreRef.current);
            pushFloat(item.x, `+${gained}`, true);
          }
          continue;
        }

        if (ny <= 102) {
          survivor.push({ ...item, y: ny });
        }
      }

      itemsRef.current = survivor;
      setItems(survivor);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const moveCatToPointer = (clientX: number) => {
    const el = stageRef.current;
    if (!el || finishedRef.current) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(9, Math.min(91, pct));
    catXRef.current = clamped;
    setCatX(clamped);
  };

  return (
    <div className="mg-stage-wrap">
      <div className="mg-hud-row">
        <span className="mg-hud-pill">
          <Timer size={14} /> 남은 시간 <strong>{timeLeft}초</strong>
        </span>
        <span className="mg-hud-pill">
          점수 <strong>{score.toLocaleString()}</strong>
        </span>
        <span className="mg-hud-pill">
          콤보 <strong>×{combo}</strong>
        </span>
        <span className="mg-hud-pill">
          캐치 <strong>{caughtCount}개</strong>
        </span>
      </div>

      <div className="mg-legend-strip">
        <span>🍥 츄르 +55</span>
        <span>🍣 연어 +95</span>
        <span>🥫 황금캔 +155</span>
        <span style={{ color: "#DC2626" }}>🐞 버그 -95</span>
      </div>

      <div
        ref={stageRef}
        className="mg-catch-stage"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          moveCatToPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || e.buttons > 0) {
            moveCatToPointer(e.clientX);
          }
        }}
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`mg-drop-token kind-${item.kind.toLowerCase()}`}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
          >
            <span>{ITEM_META[item.kind].emoji}</span>
          </div>
        ))}

        {floats.map((fl) => (
          <div
            key={fl.id}
            className={`mg-float-score ${fl.positive ? "pos" : "neg"}`}
            style={{ left: `${fl.x}%` }}
          >
            {fl.text}
          </div>
        ))}

        <div className="mg-catch-player" style={{ left: `${catX}%` }}>
          <CatAvatar type={playerCatType} size={74} />
        </div>

        <div className="mg-catch-ground" />
      </div>

      <p className="mg-control-footnote">
        모바일에서는 화면 위에서 손가락을 좌우로 슬라이드하고, PC에서는 마우스 이동 또는 ← → 키를 사용하세요.
      </p>
    </div>
  );
}
