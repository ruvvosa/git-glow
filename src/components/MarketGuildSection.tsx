import React, { useEffect, useState } from "react";
import { ShoppingBag, Shield, Plus, LogOut } from "lucide-react";
import {
  CAT_BY_TYPE,
  CatSpecies,
  FarmBackground,
  ShopItem,
} from "../../shared/cats";
import { OwnedCatView, renderFarmModeSvg } from "../../shared/catSvg";
import { CatGuild, UserProfile, apiFetch, toSvgDataUri } from "../types";
import { CatAvatar } from "./CatAvatar";
import { CatGachaPanel } from "./CatGachaPanel";

interface Props {
  mode: "MARKET" | "GUILD";
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  backgrounds: FarmBackground[];
  shopItems: ShopItem[];
  guilds: CatGuild[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onGuildsUpdated: (guilds: CatGuild[]) => void;
  onRequireAuth: () => void;
}

export function MarketGuildSection({
  mode,
  user,
  catalogCats,
  backgrounds,
  shopItems,
  guilds,
  onUserUpdated,
  onNotify,
  onGuildsUpdated,
  onRequireAuth,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [targetCatId, setTargetCatId] = useState<string>("");

  // Guild form state
  const [guildTitle, setGuildTitle] = useState("");
  const [guildBody, setGuildBody] = useState("");
  const [guildIcon, setGuildIcon] = useState("NEBULA_SPACE_CAT");
  const [guildBg, setGuildBg] = useState("TWILIGHT_CLOUD");

  useEffect(() => {
    const ownedIds = new Set(user?.cats.map((c) => c.id) ?? []);
    if (targetCatId && !ownedIds.has(targetCatId)) {
      setTargetCatId("");
    }
  }, [user?.cats, targetCatId]);

  async function handleBuyOrEquipBg(bgId: string) {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
      const owned = user.ownedBackgrounds.includes(bgId);
      const res = await apiFetch<{ user: UserProfile }>(
        owned ? "/api/users/backgrounds" : "/api/shops/backgrounds",
        {
          method: owned ? "PUT" : "POST",
          body: JSON.stringify({ username: user.username, backgroundId: bgId }),
        }
      );
      onUserUpdated(
        res.user,
        owned
          ? "놀이터 배경 테마를 변경했습니다."
          : "새 놀이터 배경을 구매 및 적용했습니다."
      );
    } catch (e) {
      onNotify?.(e instanceof Error ? e.message : "배경 처리 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleBuyItem(itemId: string) {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; message: string }>(
        "/api/shops/items",
        {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            itemId,
            targetCatId: targetCatId || user.cats[0]?.id,
          }),
        }
      );
      onUserUpdated(res.user, res.message);
    } catch (e) {
      onNotify?.(e instanceof Error ? e.message : "구매 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDropCat(catId: string) {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; givenPoint: number }>(
        `/api/shops/drop/${catId}`,
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      onUserUpdated(
        res.user,
        `고양이를 분양 보내고 +${res.givenPoint.toLocaleString()}P를 환급받았습니다.`
      );
    } catch (e) {
      onNotify?.(e instanceof Error ? e.message : "분양 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateGuild(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; guilds: CatGuild[] }>(
        "/api/guilds",
        {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            title: guildTitle,
            body: guildBody,
            guildIcon,
            farmType: guildBg,
            catId: targetCatId || user.cats[0]?.id,
          }),
        }
      );
      setGuildTitle("");
      setGuildBody("");
      onGuildsUpdated(res.guilds);
      onUserUpdated(res.user, "새 고양이 길드를 창설했습니다!");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "길드 창설 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinGuild(guildId: string) {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; guilds: CatGuild[] }>(
        `/api/guilds/${guildId}/join`,
        {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            catId: targetCatId || user.cats[0]?.id,
          }),
        }
      );
      onGuildsUpdated(res.guilds);
      onUserUpdated(res.user, "길드에 합류했습니다.");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "길드 가입 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleLeaveGuild() {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; guilds: CatGuild[] }>(
        "/api/guilds/leave",
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      onGuildsUpdated(res.guilds);
      onUserUpdated(res.user, "길드에서 탈퇴했습니다.");
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : "길드 탈퇴 실패", "error");
    } finally {
      setBusy(false);
    }
  }

  // ================= GUILD MODE =================
  if (mode === "GUILD") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="two-col-grid">
          <div className="gp-card">
            <h2 style={{ fontSize: 21 }}>고양이 길드 라운지</h2>
            <p className="gp-section-sub" style={{ marginBottom: 14 }}>
              길드원들의 대표 식빵냥이 하나의 캣타워 배지에 모여 산책하며 주간 기여도를 합산합니다.
            </p>

            {user && user.cats.length > 0 ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-secondary)" }}>
                  파견 고양이:
                </span>
                <select
                  className="pf-select"
                  value={targetCatId}
                  onChange={(e) => setTargetCatId(e.target.value)}
                >
                  {user.cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                    </option>
                  ))}
                </select>
                {user.joinedGuildId && (
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={busy}
                    onClick={handleLeaveGuild}
                  >
                    <LogOut size={14} /> 길드 탈퇴
                  </button>
                )}
              </div>
            ) : (
              <button type="button" className="btn-lilac" onClick={onRequireAuth}>
                GitHub 연동 후 길드 참여하기
              </button>
            )}
          </div>

          <form className="gp-card tinted" onSubmit={handleCreateGuild}>
            <h3 style={{ fontSize: 17, marginBottom: 10 }}>
              <Plus size={16} style={{ verticalAlign: "middle", marginRight: 4 }} />
              새 길드 창설 (600P)
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <input
                className="pf-input"
                placeholder="길드 이름 (예: 치즈냥 오픈소스단)"
                value={guildTitle}
                onChange={(e) => setGuildTitle(e.target.value)}
                required
              />
              <input
                className="pf-input"
                placeholder="길드 한 줄 소개"
                value={guildBody}
                onChange={(e) => setGuildBody(e.target.value)}
              />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <select
                  className="pf-select"
                  style={{ flex: "1 1 160px", minWidth: 0 }}
                  value={guildIcon}
                  onChange={(e) => setGuildIcon(e.target.value)}
                >
                  {catalogCats.map((c) => (
                    <option key={c.type} value={c.type}>
                      마스코트: {c.nameKo}
                    </option>
                  ))}
                </select>
                <select
                  className="pf-select"
                  style={{ flex: "1 1 160px", minWidth: 0 }}
                  value={guildBg}
                  onChange={(e) => setGuildBg(e.target.value)}
                >
                  {backgrounds.map((b) => (
                    <option key={b.id} value={b.id}>
                      배경: {b.nameKo}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="btn-coral"
                disabled={busy || Boolean(user?.joinedGuildId)}
              >
                <Shield size={14} /> 600P로 길드 창설하기
              </button>
            </div>
          </form>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {guilds.map((g) => {
            const isMember = user?.joinedGuildId === g.id;
            return (
              <div key={g.id} className="gp-card">
                <div className="gp-section-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div className="gp-avatar-stage" style={{ width: 58, height: 58 }}>
                      <CatAvatar type={g.guildIcon} size={48} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: 19 }}>{g.title}</h3>
                      <p className="gp-section-sub">
                        {g.body} · 멤버 {g.members.length}명 · 주간 합산 커밋{" "}
                        <strong style={{ color: "var(--deep-rose)" }}>
                          {g.totalContributions.toLocaleString()}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {isMember ? (
                    <span className="mention-chip">내 소속 길드 ✓</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-coral"
                      disabled={busy || Boolean(user?.joinedGuildId)}
                      onClick={() => handleJoinGuild(g.id)}
                    >
                      길드 합류하기
                    </button>
                  )}
                </div>

                <div
                  style={{
                    borderRadius: 14,
                    overflow: "hidden",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <img
                    src={toSvgDataUri(
                      renderFarmModeSvg({
                        username: g.leaderUsername,
                        contributions: g.totalContributions,
                        backgroundId: g.farmType,
                        guildTitle: g.title,
                        cats: g.members.map(
                          (m): OwnedCatView => ({
                            id: m.catId,
                            type: m.catType,
                            level: m.catLevel,
                            exp: 0,
                            visible: true,
                            dropRate: "1%",
                            grade: "DEFAULT",
                            acquiredAt: g.createdAt,
                          })
                        ),
                      })
                    )}
                    alt={g.title}
                    style={{ width: "100%", height: "auto", display: "block" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ================= MARKET MODE (SHOP) =================
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="gp-toolbar">
        <span className="gp-seg-btn active" style={{ cursor: "default" }}>
          <ShoppingBag size={14} /> 포인트 상점
        </span>

        <span className="mention-chip">
          보유 포인트: {(user?.points ?? 0).toLocaleString()}P
        </span>
      </div>

      <CatGachaPanel
        user={user}
        onUserUpdated={onUserUpdated}
        onNotify={onNotify}
        onRequireAuth={onRequireAuth}
      />

      <div className="gp-card">
        <div className="gp-section-head">
          <div>
            <h2 style={{ fontSize: 20 }}>놀이터 배경 테마</h2>
                <p className="gp-section-sub">
                  구매한 배경은 내 식빵냥 놀이터와 README Farm 배지에 즉시 반영됩니다.
                </p>
              </div>
            </div>

            <div className="cats-grid">
              {backgrounds.map((bg) => {
                const owned = user?.ownedBackgrounds.includes(bg.id) ?? false;
                const equipped = user?.equippedBackground === bg.id;
                return (
                  <div
                    key={bg.id}
                    className="gp-cat-card"
                    style={{ gap: 10 }}
                  >
                    <div
                      style={{
                        height: 76,
                        borderRadius: 12,
                        background: bg.skyBottom,
                        border: "1px solid var(--border-subtle)",
                        display: "flex",
                        alignItems: "flex-end",
                        padding: 10,
                        color: bg.textColor,
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      {bg.nameKo}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--ink-muted)", flex: 1 }}>
                      {bg.description}
                    </div>
                    <button
                      type="button"
                      className={equipped ? "btn-lilac" : "btn-coral"}
                      disabled={busy || equipped}
                      onClick={() => handleBuyOrEquipBg(bg.id)}
                    >
                      {equipped
                        ? "적용 중 ✓"
                        : owned
                        ? "장착하기"
                        : `${bg.price.toLocaleString()}P 구매`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="gp-card">
            <div className="gp-section-head">
              <div>
                <h2 style={{ fontSize: 20 }}>성장 특식 아이템</h2>
                <p className="gp-section-sub">
                  선택한 고양이의 레벨을 빠르게 올려 Lv.10 진화를 앞당길 수 있습니다.
                </p>
              </div>
              {user && user.cats.length > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-secondary)" }}>
                    급여 대상:
                  </span>
                  <select
                    className="pf-select"
                    value={targetCatId}
                    onChange={(e) => setTargetCatId(e.target.value)}
                  >
                    {user.cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="two-col-grid">
              {shopItems
                .filter((item) => item.id !== "PRISM_YARN_CAPSULE")
                .map((item) => (
                <div key={item.id} className="gp-card tinted" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <span className="mention-chip" style={{ width: "fit-content" }}>
                    스페셜 아이템
                  </span>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{item.nameKo}</div>
                  <div style={{ fontSize: 13, color: "var(--ink-secondary)", flex: 1 }}>
                    {item.description}
                  </div>
                  <button
                    type="button"
                    className="btn-coral"
                    style={{ marginTop: 6 }}
                    disabled={busy}
                    onClick={() => handleBuyItem(item.id)}
                  >
                    {item.price.toLocaleString()}P 구매하기
                  </button>
                </div>
              ))}
            </div>
          </div>

          {user && user.cats.length > 1 && (
            <div className="gp-card">
              <h3 style={{ fontSize: 18, marginBottom: 4 }}>여분 고양이 분양 환급</h3>
              <p className="gp-section-sub" style={{ marginBottom: 12 }}>
                중복 고양이를 분양 보내면 등급과 레벨에 따라 포인트를 돌려받습니다.
              </p>
              <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                {user.cats.map((c) => {
                  const sp = CAT_BY_TYPE[c.type];
                  const reward = (sp?.baseSellPoints ?? 180) + c.level * 45;
                  return (
                    <div
                      key={c.id}
                      className="gp-card tinted"
                      style={{ minWidth: 160, padding: 12, textAlign: "center" }}
                    >
                      <CatAvatar type={c.type} size={48} />
                      <div style={{ fontWeight: 700, fontSize: 13, marginTop: 4 }}>
                        {sp?.nameKo ?? c.type} · Lv.{c.level}
                      </div>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ marginTop: 8, width: "100%", padding: "6px 8px", fontSize: 12 }}
                        disabled={busy || user.guildCatId === c.id}
                        onClick={() => handleDropCat(c.id)}
                      >
                        +{reward}P 환급
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
    </div>
  );
}
