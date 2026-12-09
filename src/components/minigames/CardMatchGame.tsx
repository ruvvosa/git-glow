import { deck, type Play } from "../../../shared/arcade";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Layers, Timer } from "lucide-react";
import { CAT_BY_TYPE, CatSpecies } from "../../../shared/cats";
import { CatAvatar } from "../CatAvatar";

interface Props {
  play: Play;
  catalogCats: CatSpecies[];
  onFinish: (score: number, summary: string) => void;
}

interface MemoryCard {
  uid: string;
  catType: string;
  matched: boolean;
}

const PAIR_COUNT = 8;
const TIME_LIMIT_SEC = 75;

function buildDeck(catalogCats: CatSpecies[], seed: number): MemoryCard[] {
  const pool = catalogCats.filter((c) => !c.adminOnly && !c.secretOnly);
  const shuffledPool = [...(pool.length >= PAIR_COUNT ? pool : catalogCats)].sort(
    () => Math.random() - 0.5
  );
  const chosen = shuffledPool.slice(0, PAIR_COUNT);

  return deck(seed).map((pair, i) => ({
    uid: String(i), catType: chosen[pair].type, matched: false,
  }));
}

export function CardMatchGame({ play, catalogCats, onFinish }: Props) {
  const initialDeck = useMemo(() => buildDeck(catalogCats, play.seed), [catalogCats,play.seed]);
  const [cards, setCards] = useState<MemoryCard[]>(initialDeck);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedRef = useRef(0);
  const movesRef = useRef(0);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const start = useRef(performance.now());
  const finishTimer = useRef<number>(undefined);
  const flipTimer = useRef<number>(undefined);
  const timeout = () => {
    finishedRef.current = true;
    onFinishRef.current(matchedRef.current * 70,`제한시간 종료 · ${matchedRef.current}/${PAIR_COUNT}쌍 매칭 성공`);
  };
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (finishedRef.current) return;
      const sec = Math.floor((performance.now() - start.current) / 1000);
      elapsedRef.current = sec;
      setElapsedSec(sec);

      if (sec >= TIME_LIMIT_SEC) {
        timeout();
      }
    }, 250);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(finishTimer.current);
      window.clearTimeout(flipTimer.current);
    };
  }, []);

  const handleCardClick = (idx: number) => {
    if (finishedRef.current || locked) return;
    const elapsed = Math.floor(performance.now()-start.current);
    if (elapsed >= TIME_LIMIT_SEC*1000) { timeout(); return; }
    elapsedRef.current = Math.floor(elapsed/1000);
    if (cards[idx]?.matched) return;
    if (flippedIndices.includes(idx)) return;

    play.inputs.push([elapsed,idx]);
    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstIdx, secondIdx] = nextFlipped;
      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);

      if (cards[firstIdx].catType === cards[secondIdx].catType) {
        const nextMatched = matchedRef.current + 1;
        matchedRef.current = nextMatched;
        setMatchedPairs(nextMatched);

        setCards((prev) =>
          prev.map((card, cIdx) =>
            cIdx === firstIdx || cIdx === secondIdx
              ? { ...card, matched: true }
              : card
          )
        );
        setFlippedIndices([]);

        if (nextMatched >= PAIR_COUNT) {
          finishedRef.current = true;
          const speedBonus = Math.max(0, (60 - elapsedRef.current) * 5);
          const accuracyBonus = Math.max(0, (22 - nextMoves) * 16);
          const totalScore = Math.min(1000, 520 + speedBonus + accuracyBonus);
          finishTimer.current = window.setTimeout(() => {
            onFinishRef.current(
              totalScore,
              `${elapsedRef.current}초 만에 ${nextMoves}번 뒤집어 8쌍 올클리어!`
            );
          }, 380);
        }
      } else {
        setLocked(true);
        flipTimer.current = window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 560);
      }
    }
  };

  const timeRemaining = Math.max(0, TIME_LIMIT_SEC - elapsedSec);

  return (
    <div className="mg-stage-wrap">
      <div className="mg-hud-row">
        <span className="mg-hud-pill">
          <Timer size={14} /> 남은 시간 <strong>{timeRemaining}초</strong>
        </span>
        <span className="mg-hud-pill">
          <Layers size={14} /> 맞춘 짝{" "}
          <strong>
            {matchedPairs}/{PAIR_COUNT}
          </strong>
        </span>
        <span className="mg-hud-pill">
          뒤집기 <strong>{moves}회</strong>
        </span>
      </div>

      <div className="mg-card-grid">
        {cards.map((card, idx) => {
          const isOpen = card.matched || flippedIndices.includes(idx);
          const sp = CAT_BY_TYPE[card.catType];
          return (
            <button
              key={card.uid}
              type="button"
              className={`mg-memory-card ${isOpen ? "is-open" : ""} ${
                card.matched ? "is-matched" : ""
              }`}
              onClick={() => handleCardClick(idx)}
              aria-label={isOpen ? sp?.nameKo ?? "식빵냥 카드" : `${idx + 1}번 뒤집힌 카드`}
            >
              {isOpen ? (
                <div className="mg-card-front">
                  <CatAvatar type={card.catType} size={56} animated={false} />
                  <span className="mg-card-name">{sp?.nameKo ?? "식빵냥"}</span>
                </div>
              ) : (
                <div className="mg-card-back">
                  <span className="mg-card-paw">🐾</span>
                  <span className="mg-card-brand">GitCat</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
