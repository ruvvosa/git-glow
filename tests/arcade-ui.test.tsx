// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { CAT_CATALOG, MINIGAME_CATALOG } from "../shared/cats";
import { deck } from "../shared/arcade";
import { CardMatchGame } from "../src/components/minigames/CardMatchGame";
import { LoafBakeGame } from "../src/components/minigames/LoafBakeGame";
import { TowerPetGame } from "../src/components/minigames/TowerPetGame";
import { ChuruCatchGame } from "../src/components/minigames/ChuruCatchGame";
import { ArcadeRankQuizSection } from "../src/components/ArcadeRankQuizSection";
import { GitGlowStore } from "../server/store";
import type { UserProfile } from "../src/types";

vi.mock("../src/components/CatAvatar", () => ({ CatAvatar: () => null }));
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const click = (el: HTMLElement) => act(() => el.click());
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const button = (label: string) =>
  Array.from(host.querySelectorAll("button")).find((b) =>
    b.textContent?.includes(label),
  )!;

it.each([false, true])(
  "resolves the last card at its click deadline (late=%s)",
  (late) => {
    const finish = vi.fn(),
      seed = 25,
      cards = deck(seed);
    act(() =>
      root.render(
        <CardMatchGame
          catalogCats={CAT_CATALOG}
          play={{ seed, inputs: [] }}
          onFinish={finish}
        />,
      ),
    );
    const buttons = host.querySelectorAll("button");
    for (let i = 0; i < 8; i++) {
      click(buttons[cards.indexOf(i)]);
      if (i === 7 && late) vi.spyOn(performance, "now").mockReturnValue(75001);
      click(buttons[cards.lastIndexOf(i)]);
    }
    if (late) expect(finish.mock.calls[0][0]).toBe(490);
    else {
      wait(379);
      expect(finish).not.toHaveBeenCalled();
      act(() => root.render(null));
      wait(1);
      expect(finish).not.toHaveBeenCalled();
    }
    vi.restoreAllMocks();
  },
);
it("keeps the tower deadline and clears held movement on blur", () => {
  const finish = vi.fn(),
    play = { seed: 10, inputs: [] };
  const tower = () => (
    <TowerPetGame
      play={play}
      catalogCats={[...CAT_CATALOG]}
      onFinish={finish}
    />
  );
  act(() => root.render(tower()));
  wait(15000);
  act(() => root.render(tower()));
  wait(15000);
  expect(finish).toHaveBeenCalledTimes(1);
  act(() =>
    root.render(
      <ChuruCatchGame
        play={play}
        playerCatType="CHEESE_CAT"
        onFinish={finish}
      />,
    ),
  );
  const x = () =>
    host.querySelector<HTMLElement>(".mg-catch-player")!.style.left;
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
  });
  wait(100);
  const moved = x();
  expect(parseFloat(moved)).toBeGreaterThan(50);
  act(() => {
    window.dispatchEvent(new Event("blur"));
  });
  wait(100);
  expect(x()).toBe(moved);
});
it("scopes baking to the oven and cancels pending finish on exit", () => {
  const play = { seed: 1, inputs: [] },
    finish = vi.fn();
  act(() =>
    root.render(
      <LoafBakeGame play={play} playerCatType="CHEESE_CAT" onFinish={finish} />,
    ),
  );
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
  expect(play.inputs).toHaveLength(0);
  const oven = host.querySelector<HTMLElement>("[role=button]")!;
  act(() =>
    oven.dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    ),
  );
  wait(1900);
  click(button("꺼내기"));
  wait(1600);
  click(button("꺼내기"));
  expect(play.inputs).toHaveLength(3);
  act(() => root.render(null));
  wait(360);
  expect(finish).not.toHaveBeenCalled();
});
it("applies a late profile without replacing the new game, then retries its failed settlement", async () => {
  const profile = new GitGlowStore(null).getUser(
    "nyan-architect",
  )! as UserProfile;
  const update = vi.fn(),
    notify = vi.fn(),
    rank = {
      type: "WEEKLY_USER_CONTRIBUTIONS" as const,
      ranks: [],
      lastWeekWinners: [],
    };
  let resolveA!: (r: Response) => void;
  const json = (x: unknown) => new Response(JSON.stringify(x));
  const response = {
    user: profile,
    score: 1000,
    awardedPoints: 300,
    bestScore: 1000,
    dailyCap: 900,
    dailyPointsEarned: 300,
  };
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(json({ runId: "A", seed: 1 }))
    .mockImplementationOnce(() => new Promise<Response>((r) => (resolveA = r)))
    .mockResolvedValueOnce(json({ runId: "B", seed: 1 }))
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(json(response));
  vi.stubGlobal("fetch", fetcher);
  act(() =>
    root.render(
      <ArcadeRankQuizSection
        user={profile}
        catalogCats={CAT_CATALOG}
        backgrounds={[]}
        shopItems={[]}
        guilds={[]}
        rankingsUser={rank}
        rankingsGuild={rank}
        minigames={[MINIGAME_CATALOG[3]]}
        onUserUpdated={update}
        onNotify={notify}
        onGuildsUpdated={vi.fn()}
        onRequireAuth={vi.fn()}
      />,
    ),
  );
  const start = async () => {
    await act(async () => button("게임 시작").click());
  };
  const finish = async () => {
    const cards = deck(1),
      buttons = host.querySelectorAll<HTMLButtonElement>(".mg-memory-card");
    for (let i = 0; i < 8; i++) {
      click(buttons[cards.indexOf(i)]);
      click(buttons[cards.lastIndexOf(i)]);
    }
    await act(async () => {
      vi.advanceTimersByTime(380);
    });
  };
  await start();
  await finish();
  click(button("게임 목록"));
  await start();
  await act(async () => resolveA(json(response)));
  expect(update).toHaveBeenCalledTimes(1);
  expect(host.querySelectorAll(".mg-memory-card")).toHaveLength(16);
  await finish();
  expect(host.querySelector("[role=alert]")).toBeTruthy();
  expect(host.textContent).toContain("1,000");
  expect(host.textContent).not.toContain("기록만 갱신");
  await act(async () => button("정산 다시 시도").click());
  expect(fetcher.mock.calls[4][1].body).toBe(fetcher.mock.calls[3][1].body);
  expect(update).toHaveBeenCalledTimes(2);
});
