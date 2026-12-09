import { towerBoard, type Play } from "../../../shared/arcade";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Timer } from "lucide-react";
import { CatSpecies } from "../../../shared/cats";
import { CatAvatar } from "../CatAvatar";

interface Props {
  play: Play;
  catalogCats: CatSpecies[];
  onFinish: (score: number, summary: string) => void;
}

type HoleKind = "NORMAL" | "GOLDEN" | "BUG";

interface ActiveMole {
  token: number;
  kind: HoleKind;
  catType: string;
  expiresAt: number;
}

const GAME_SECONDS = 30;
const HOLE_COUNT = 9;

export function TowerPetGame({ play, catalogCats, onFinish }: Props) {
  const playableTypes = useMemo(() => {
    const publicCats = catalogCats.filter((c) => !c.adminOnly && !c.secretOnly);
    return (publicCats.length > 0 ? publicCats : catalogCats).map((c) => c.type);
  }, [catalogCats]);

  const [holes, setHoles] = useState<Array<ActiveMole | null>>(() =>
    Array(HOLE_COUNT).fill(null)
  );
  const [holeFx, setHoleFx] = useState<Record<number, { text: string; positive: boolean }>>({});
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [petCount, setPetCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);

  const holesRef = useRef<Array<ActiveMole | null>>(Array(HOLE_COUNT).fill(null));
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const petRef = useRef(0);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const startTs = useRef(performance.now());
  const board = useMemo(() => towerBoard(play.seed), [play.seed]);
  const used = useRef(new Set<number>());
  const timers = useRef<Record<number,number>>({});
  useEffect(() => () => Object.values(timers.current).forEach(window.clearTimeout), []);
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;
      const now = performance.now();
      const elapsed = (now - startTs.current) / 1000;
      const remain = Math.max(0, GAME_SECONDS - elapsed);
      const ceilRemain = Math.ceil(remain);
      setTimeLeft(ceilRemain);

      if (remain <= 0) {
        finishedRef.current = true;
        window.clearInterval(interval);
        onFinishRef.current(
          Math.min(1600, Math.max(0, scoreRef.current)),
          `총 ${petRef.current}마리 쓰다듬기 성공!`
        );
        return;
      }

      const t = elapsed * 1000;
      const next: Array<ActiveMole|null> = Array(HOLE_COUNT).fill(null);
      for (const target of board) {
        if (target.t<=t && t<target.until && !used.current.has(target.t))
          next[target.hole] = {token:target.t,kind:target.kind as HoleKind,
            expiresAt:target.until,catType: playableTypes[Math.floor(target.avatar*playableTypes.length)] ?? "CHEESE_CAT"};
      }
      holesRef.current = next;
      setHoles(next);
    }, 150);

    return () => window.clearInterval(interval);
  }, [playableTypes,board]);

  const tapHole = (idx: number) => {
    if (finishedRef.current) return;
    const slot = holesRef.current[idx];
    const t = Math.floor(performance.now()-startTs.current);
    if (!slot || t>=30000 || t>=slot.expiresAt) return;
    play.inputs.push([t,idx]);
    used.current.add(slot.token);

    const next = [...holesRef.current];
    next[idx] = null;
    holesRef.current = next;
    setHoles(next);

    const isFever = t >= 20000;
    const mult = isFever ? 1.5 : 1;

    if (slot.kind === "BUG") {
      comboRef.current = 0;
      scoreRef.current = Math.max(0, scoreRef.current - 90);
      setCombo(0);
      setScore(scoreRef.current);
      setHoleFx((prev) => ({ ...prev, [idx]: { text: "-90", positive: false } }));
    } else {
      comboRef.current += 1;
      petRef.current += 1;
      const base = slot.kind === "GOLDEN" ? 120 : 60;
      const gained = Math.round(
        (base + Math.min(30, (comboRef.current - 1) * 4)) * mult
      );
      scoreRef.current += gained;
      setCombo(comboRef.current);
      setPetCount(petRef.current);
      setScore(scoreRef.current);
      setHoleFx((prev) => ({
        ...prev,
        [idx]: { text: `+${gained}`, positive: true },
      }));
    }

    window.clearTimeout(timers.current[idx]);
    timers.current[idx] = window.setTimeout(() => {
      setHoleFx((prev) => {
        if (!prev[idx]) return prev;
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });
      delete timers.current[idx];
    }, 520);
  };

  const isFever = timeLeft <= 10;

  return (
    <div className="mg-stage-wrap">
      <div className="mg-hud-row">
        <span className={`mg-hud-pill ${isFever ? "is-fever" : ""}`}>
          <Timer size={14} /> 남은 시간 <strong>{timeLeft}초</strong>
          {isFever && " · FEVER ×1.5!"}
        </span>
        <span className="mg-hud-pill">
          점수 <strong>{score.toLocaleString()}</strong>
        </span>
        <span className="mg-hud-pill">
          콤보 <strong>×{combo}</strong>
        </span>
        <span className="mg-hud-pill">
          쓰다듬기 <strong>{petCount}회</strong>
        </span>
      </div>

      <div className="mg-legend-strip">
        <span>🐱 일반 식빵냥 +60</span>
        <span style={{ color: "#D97706", fontWeight: 800 }}>
          ✨ 황금 반짝냥 +120
        </span>
        <span style={{ color: "#DC2626" }}>🐞 버그 폭탄 -90</span>
      </div>

      <div className={`mg-tower-grid ${isFever ? "is-fever" : ""}`}>
        {holes.map((slot, idx) => {
          const fx = holeFx[idx];
          return (
            <button
              key={idx}
              type="button"
              className={`mg-tower-hole ${slot ? `active kind-${slot.kind.toLowerCase()}` : ""}`}
              onClick={() => tapHole(idx)}
              aria-label={`캣타워 ${idx + 1}번 칸 · ${!slot ? "빈 칸" : slot.kind === "BUG" ? "버그" : slot.kind === "GOLDEN" ? "황금 고양이" : "일반 고양이"}`}
            >
              <div className="mg-hole-interior">
                {slot?.kind === "BUG" && (
                  <div className="mg-hole-bug" role="img" aria-label="버그 폭탄">
                    🐞
                  </div>
                )}
                {slot && slot.kind !== "BUG" && (
                  <div className="mg-hole-cat">
                    {slot.kind === "GOLDEN" && (
                      <span className="mg-golden-aura">
                        <Sparkles size={13} /> 황금냥
                      </span>
                    )}
                    <CatAvatar type={slot.catType} size={68} animated={false} />
                  </div>
                )}
              </div>
              <div className="mg-hole-ledge" />
              {fx && (
                <span className={`mg-hole-fx ${fx.positive ? "pos" : "neg"}`}>
                  {fx.text}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
