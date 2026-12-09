import { MINIGAME_BY_ID, type MinigameId } from "./cats.js";

export type Input = [number, number]; // elapsed milliseconds and control value
export interface Play {
  seed: number;
  inputs: Input[];
}
export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
export function deck(seed: number) {
  const cards = Array.from({ length: 16 }, (_, i) => i >> 1);
  const rng = randomSource(seed);
  for (let i = 15; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
export function ovenPosition(round: number, combo: number, elapsed: number) {
  const speed = 92 + (round - 1) * 9 + Math.min(40, combo * 6);
  const phase = round === 1 ? 12 : round % 2 ? 10 : 106;
  return 98 - Math.abs(96 - ((phase + (speed * elapsed) / 1000) % 192));
}
export function towerBoard(seed: number) {
  const rng = randomSource(seed);
  const holes = Array<number>(9).fill(0);
  const targets = [];
  for (let t = 150; t < 30000; t += 150) {
    const empty = holes.flatMap((until, i) => (until <= t ? [i] : []));
    if (9 - empty.length >= (t >= 20000 ? 3 : 2)) continue;
    const hole = empty[Math.floor(rng() * empty.length)];
    const r = rng();
    const kind = r < 0.19 ? "BUG" : r < 0.36 ? "GOLDEN" : "NORMAL";
    const until = t + (t >= 20000 ? 820 + rng() * 340 : 1050 + rng() * 450);
    holes[hole] = until;
    targets.push({ hole, t, until, kind, avatar: rng() });
  }
  return targets;
}
export function snacks(seed: number) {
  const rng = randomSource(seed);
  const drops = [];
  for (let t = 250; t < 30000; ) {
    const r = rng();
    const kind =
      r < 0.22 ? "BUG" : r < 0.34 ? "GOLD_CAN" : r < 0.62 ? "SALMON" : "CHURU";
    drops.push({
      id: drops.length,
      t,
      kind,
      x: 9 + rng() * 82,
      speed: (36 + rng() * 20) * (1 + t / 24000),
    });
    t += Math.max(240, (480 - t * 0.006) * (0.85 + rng() * 0.3));
  }
  return drops;
}
export const snackPoints = { BUG: -95, GOLD_CAN: 155, SALMON: 95, CHURU: 55 };
export function catchFrame(
  drops: ReturnType<typeof snacks>,
  caught: Set<number>,
  t: number,
  x: number,
) {
  const visible = [],
    hits = [];
  for (const d of drops) {
    const y = -4 + ((t - d.t) * d.speed) / 1000;
    if (d.t > t || y > 102 || caught.has(d.id)) continue;
    if (y >= 75 && y <= 92 && Math.abs(d.x - x) <= 12.5) {
      caught.add(d.id);
      hits.push(d);
    } else visible.push({ ...d, y });
  }
  return { visible, hits };
}

function invalid(): never {
  throw new Error("플레이 기록을 확인할 수 없습니다.");
}
export function replay(
  game: MinigameId,
  seed: number,
  evidence: unknown,
  age: number,
) {
  if (!Array.isArray(evidence) || evidence.length > 2000) invalid();
  let last = -1,
    score = 0,
    combo = 0;
  const inputs: Input[] = evidence.map((pair) => {
    if (!Array.isArray(pair) || pair.length !== 2) invalid();
    const [t, x] = pair;
    if (
      !Number.isSafeInteger(t) ||
      t < 0 ||
      t < last ||
      t > age ||
      !Number.isFinite(x)
    )
      invalid();
    last = t;
    return [t, x];
  });
  if (game === "LOAF_BAKE") {
    let start = 0,
      hearts = 3;
    for (const [i, [t, x]] of inputs.entries()) {
      if (x !== 0 || (i && t - start < 220) || i >= 12 || !hearts) invalid();
      const p = ovenPosition(i + 1, combo, t - start);
      if (p >= 43 && p <= 57) score += 115 + Math.min(45, combo++ * 9);
      else {
        combo = 0;
        if (p >= 29 && p <= 71) score += 65;
        else hearts--;
      }
      start = t;
    }
    if (hearts && inputs.length !== 12) invalid();
  } else if (game === "CARD_MATCH") {
    const cards = deck(seed),
      matched = new Set<number>();
    let first = -1,
      moves = 0,
      unlock = 0;
    for (const [t, x] of inputs) {
      if (
        t >= 75000 ||
        t < unlock ||
        !Number.isInteger(x) ||
        x < 0 ||
        x >= 16 ||
        x === first ||
        matched.has(cards[x])
      )
        invalid();
      if (first < 0) first = x;
      else {
        moves++;
        if (cards[first] === cards[x]) matched.add(cards[x]);
        else unlock = t + 560;
        first = -1;
      }
    }
    if (matched.size < 8 && age < 75000) invalid();
    score =
      matched.size === 8
        ? 520 +
          Math.max(0, 60 - Math.floor(last / 1000)) * 5 +
          Math.max(0, 22 - moves) * 16
        : matched.size * 70;
  } else if (game === "TOWER_PET") {
    if (age < 30000) invalid();
    const targets = towerBoard(seed),
      used = new Set<number>();
    for (const [t, x] of inputs) {
      const target = targets.find(
        (a) => a.hole === x && a.t <= t && t < a.until,
      );
      if (t >= 30000 || !target || used.has(target.t)) invalid();
      used.add(target.t);
      if (target.kind === "BUG") {
        score = Math.max(0, score - 90);
        combo = 0;
      } else
        score += Math.round(
          ((target.kind === "GOLDEN" ? 120 : 60) + Math.min(30, combo++ * 4)) *
            (t >= 20000 ? 1.5 : 1),
        );
    }
  } else {
    if (age < 30000 || inputs.length !== 600) invalid();
    const drops = snacks(seed),
      caught = new Set<number>();
    for (const [i, [t, x]] of inputs.entries()) {
      if (t !== i * 50 || x < 9 || x > 91) invalid();
      for (const hit of catchFrame(drops, caught, t, x).hits) {
        const points = snackPoints[hit.kind as keyof typeof snackPoints];
        if (points < 0) {
          combo = 0;
          score = Math.max(0, score + points);
        } else score += points + Math.min(35, combo++ * 5);
      }
    }
  }
  return Math.min(MINIGAME_BY_ID[game].maxScore, score);
}
