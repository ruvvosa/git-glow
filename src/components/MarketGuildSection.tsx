import React, { useEffect, useState } from "react";
import {
  ShoppingBag,
  Gavel,
  Shield,
  Tag,
  Coins,
  Plus,
  LogOut,
} from "lucide-react";
import {
  CAT_BY_TYPE,
  CatSpecies,
  FarmBackground,
  ShopItem,
} from "../../shared/cats";
import {
  AuctionProduct,
  CatGuild,
  UserProfile,
  apiFetch,
} from "../types";
import { CatAvatar, TierBadge } from "./CatAvatar";

interface Props {
  subTab: "SHOP" | "AUCTION" | "GUILD";
  user: UserProfile | null;
  catalogCats: CatSpecies[];
  backgrounds: FarmBackground[];
  shopItems: ShopItem[];
  initialAuctions: AuctionProduct[];
  guilds: CatGuild[];
  onUserUpdated: (user: UserProfile, toast?: string) => void;
  onGuildsUpdated: (guilds: CatGuild[]) => void;
  onRequireAuth: () => void;
}

export function MarketGuildSection({
  subTab,
  user,
  catalogCats,
  backgrounds,
  shopItems,
  initialAuctions,
  guilds,
  onUserUpdated,
  onGuildsUpdated,
  onRequireAuth,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [targetCatId, setTargetCatId] = useState<string>("");

  // Auction state
  const [auctions, setAuctions] = useState<AuctionProduct[]>(initialAuctions);
  const [auctionView, setAuctionView] = useState<"ON_SALE" | "SOLD_OUT">("ON_SALE");
  const [filterSpecies, setFilterSpecies] = useState<string>("ALL");
  const [orderType, setOrderType] = useState<"CREATED_AT" | "PRICE" | "LEVEL">("CREATED_AT");
  const [sellCatId, setSellCatId] = useState<string>("");
  const [sellPrice, setSellPrice] = useState<string>("950");

  // Guild form state
  const [guildTitle, setGuildTitle] = useState("");
  const [guildBody, setGuildBody] = useState("");
  const [guildIcon, setGuildIcon] = useState("NEBULA_SPACE_CAT");
  const [guildBg, setGuildBg] = useState("TWILIGHT_CLOUD");
  const [guildBust, setGuildBust] = useState(1);

  async function refreshAuctions() {
    try {
      const q = new URLSearchParams({
        state: auctionView,
        personaType: filterSpecies,
        orderType,
        sortDirection: orderType === "PRICE" ? "ASC" : "DESC",
      });
      const res = await apiFetch<{ products: AuctionProduct[] }>(
        `/api/auctions/products?${q.toString()}`
      );
      setAuctions(res.products);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (subTab === "AUCTION") {
      refreshAuctions();
    }
  }, [subTab, auctionView, filterSpecies, orderType]);

  // --- Shop Handlers ---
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
        owned ? "농장 배경 테마를 변경했습니다!" : "새 농장 배경을 구매 및 적용했습니다!"
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "배경 처리 실패");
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
      alert(e instanceof Error ? e.message : "구매 실패");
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
        `고양이를 좋은 집사에게 분양 보내고 +${res.givenPoint.toLocaleString()}P를 받았습니다.`
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "분양 실패");
    } finally {
      setBusy(false);
    }
  }

  // --- Auction Handlers ---
  async function handleListAuction(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onRequireAuth();
    const chosenCat = sellCatId || user.cats[0]?.id;
    if (!chosenCat) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile; product: AuctionProduct }>(
        "/api/auctions/products",
        {
          method: "POST",
          body: JSON.stringify({
            username: user.username,
            catId: chosenCat,
            price: Number(sellPrice),
          }),
        }
      );
      setSellCatId("");
      onUserUpdated(res.user, "고양이를 경매장에 등록했습니다!");
      await refreshAuctions();
    } catch (err) {
      alert(err instanceof Error ? err.message : "등록 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleBuyAuction(productId: string) {
    if (!user) return onRequireAuth();
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        `/api/auctions/products/${productId}/buy`,
        {
          method: "POST",
          body: JSON.stringify({ username: user.username }),
        }
      );
      onUserUpdated(res.user, "경매장에서 새 고양이를 입양했습니다! 🎉");
      await refreshAuctions();
    } catch (err) {
      alert(err instanceof Error ? err.message : "구매 실패");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelAuction(productId: string) {
    if (!user) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        `/api/auctions/products/${productId}?username=${encodeURIComponent(
          user.username
        )}`,
        { method: "DELETE" }
      );
      onUserUpdated(res.user, "경매 등록을 취소하고 농장으로 데려왔습니다.");
      await refreshAuctions();
    } catch (err) {
      alert(err instanceof Error ? err.message : "취소 실패");
    } finally {
      setBusy(false);
    }
  }

  // --- Guild Handlers ---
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
      setGuildBust((b) => b + 1);
      onUserUpdated(res.user, "새 고양이 길드를 창설했습니다! 🏰");
    } catch (err) {
      alert(err instanceof Error ? err.message : "길드 창설 실패");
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
      setGuildBust((b) => b + 1);
      onUserUpdated(res.user, "길드에 합류했습니다! 내 대표 고양이가 길드 타워에 입장했어요.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "길드 가입 실패");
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
      setGuildBust((b) => b + 1);
      onUserUpdated(res.user, "길드에서 탈퇴했습니다.");
    } catch (err) {
      alert(err instanceof Error ? err.message : "길드 탈퇴 실패");
    } finally {
      setBusy(false);
    }
  }

  // ================= SHOP VIEW =================
  if (subTab === "SHOP") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div className="pf-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
            <div>
              <h2 style={{ fontSize: 26 }}>트와일라잇 포인트 상점</h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
                커밋 포인트로 농장 배경 테마와 성장 특식을 구매하거나, 고양이를 분양 보내 포인트를 얻을 수 있습니다.
              </p>
            </div>
            <span className="mention-chip">
              <ShoppingBag size={14} /> 내 포인트: {(user?.points ?? 0).toLocaleString()}P
            </span>
          </div>

          <h3 style={{ fontSize: 20, marginBottom: 12 }}>1. 농장 배경 테마</h3>
          <div className="cats-grid" style={{ marginBottom: 28 }}>
            {backgrounds.map((bg) => {
              const owned = user?.ownedBackgrounds.includes(bg.id) ?? false;
              const equipped = user?.equippedBackground === bg.id;
              return (
                <div
                  key={bg.id}
                  className="pf-card"
                  style={{
                    padding: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      height: 82,
                      borderRadius: 10,
                      background: `linear-gradient(180deg, ${bg.skyTop} 0%, ${bg.skyBottom} 68%, ${bg.groundFill} 100%)`,
                      border: "1px solid var(--color-sand-gray)",
                      display: "flex",
                      alignItems: "flex-end",
                      padding: 10,
                      color: bg.textColor,
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    {bg.nameKo}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--color-slate-warm)", flex: 1 }}>
                    {bg.description}
                  </div>
                  <button
                    className={equipped ? "btn-lilac" : "btn-ink"}
                    disabled={busy || equipped}
                    onClick={() => handleBuyOrEquipBg(bg.id)}
                  >
                    {equipped
                      ? "현재 적용 중 ✓"
                      : owned
                      ? "이 배경 장착하기"
                      : `${bg.price.toLocaleString()}P 구매`}
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <h3 style={{ fontSize: 20 }}>2. 고양이 성장 특식 & 희귀 캡슐</h3>
            {user && user.cats.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>특식 급여 대상:</span>
                <select
                  className="pf-select"
                  style={{ padding: "6px 10px", fontSize: 13 }}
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

          <div className="cats-grid">
            {shopItems.map((item) => (
              <div
                key={item.id}
                className="pf-card linen"
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <span
                  className="tier-pill"
                  style={{ background: item.badgeColor, width: "fit-content" }}
                >
                  SPECIAL ITEM
                </span>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{item.nameKo}</div>
                <div style={{ fontSize: 13, color: "var(--color-charcoal-stone)", flex: 1 }}>
                  {item.description}
                </div>
                <button
                  className="btn-ink"
                  disabled={busy}
                  onClick={() => handleBuyItem(item.id)}
                >
                  {item.price.toLocaleString()}P 구매하기
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Sell / Drop Cat for Points */}
        {user && user.cats.length > 1 && (
          <div className="pf-card">
            <h3 style={{ fontSize: 20, marginBottom: 6 }}>
              3. 고양이 분양 보내기 (포인트 환급)
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--color-slate-warm)" }}>
              여분의 고양이를 분양 보내면 등급과 레벨에 비례해 즉시 커밋 포인트를 돌려받습니다.
            </p>
            <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6 }}>
              {user.cats.map((c) => {
                const sp = CAT_BY_TYPE[c.type];
                const reward = (sp?.baseSellPoints ?? 180) + c.level * 45;
                return (
                  <div
                    key={c.id}
                    style={{
                      minWidth: 165,
                      padding: 12,
                      borderRadius: 12,
                      background: "var(--color-parchment-cream)",
                      border: "1px solid var(--color-sand-gray)",
                      textAlign: "center",
                    }}
                  >
                    <CatAvatar type={c.type} size={48} />
                    <div style={{ fontWeight: 700, fontSize: 13 }}>
                      {sp?.nameKo ?? c.type} · Lv.{c.level}
                    </div>
                    <button
                      className="btn-outline"
                      style={{ marginTop: 8, width: "100%", padding: "6px 8px", fontSize: 12 }}
                      disabled={busy || user.guildCatId === c.id}
                      onClick={() => handleDropCat(c.id)}
                    >
                      +{reward}P 분양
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

  // ================= AUCTION VIEW =================
  if (subTab === "AUCTION") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div className="two-col-grid">
          <div className="pf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 26 }}>유저 간 고양이 경매장</h2>
                <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
                  다른 집사가 키운 고레벨·희귀 고양이를 포인트로 입양하거나 내 고양이를 출품하세요.
                </p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  className={auctionView === "ON_SALE" ? "btn-ink" : "btn-outline"}
                  style={{ padding: "7px 12px", fontSize: 13 }}
                  onClick={() => setAuctionView("ON_SALE")}
                >
                  판매 중 매물
                </button>
                <button
                  className={auctionView === "SOLD_OUT" ? "btn-ink" : "btn-outline"}
                  style={{ padding: "7px 12px", fontSize: 13 }}
                  onClick={() => setAuctionView("SOLD_OUT")}
                >
                  완료된 거래 내역
                </button>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <select
                className="pf-select"
                value={filterSpecies}
                onChange={(e) => setFilterSpecies(e.target.value)}
              >
                <option value="ALL">전체 고양이 품종</option>
                {catalogCats.map((c) => (
                  <option key={c.type} value={c.type}>
                    {c.nameKo}
                  </option>
                ))}
              </select>

              <select
                className="pf-select"
                value={orderType}
                onChange={(e) =>
                  setOrderType(e.target.value as "CREATED_AT" | "PRICE" | "LEVEL")
                }
              >
                <option value="CREATED_AT">최신 등록순</option>
                <option value="PRICE">낮은 가격순</option>
                <option value="LEVEL">높은 레벨순</option>
              </select>
            </div>
          </div>

          {/* List My Cat Form */}
          <form className="pf-card linen" onSubmit={handleListAuction}>
            <h3 style={{ fontSize: 20, marginBottom: 10 }}>
              <Gavel size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />
              내 고양이 경매 출품하기
            </h3>
            {!user ? (
              <p style={{ fontSize: 13.5, color: "var(--color-slate-warm)" }}>
                GitHub 아이디를 연결하면 보유 중인 고양이를 원하는 가격에 등록할 수 있습니다.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <select
                  className="pf-select"
                  value={sellCatId}
                  onChange={(e) => setSellCatId(e.target.value)}
                >
                  {user.cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                    </option>
                  ))}
                </select>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    className="pf-input"
                    type="number"
                    min={100}
                    max={100000}
                    step={50}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="판매 희망 포인트 (P)"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="submit"
                    className="btn-ink"
                    disabled={busy || user.cats.length <= 1}
                  >
                    <Tag size={15} /> 출품 등록
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        <div className="cats-grid">
          {auctions.map((item) => {
            const sp = CAT_BY_TYPE[item.cat.type];
            const isMine =
              user &&
              user.username.toLowerCase() === item.sellerUsername.toLowerCase();

            return (
              <div
                key={item.id}
                className="pf-card"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <TierBadge dropRate={item.cat.dropRate} grade={item.cat.grade} />
                  <span style={{ fontSize: 12, color: "var(--color-slate-warm)" }}>
                    출품자 @{item.sellerUsername}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <CatAvatar type={item.cat.type} size={64} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>
                      {sp?.nameKo ?? item.cat.type}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--color-deep-violet)" }}>
                      Lv.{item.cat.level}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
                      <Coins size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                      {item.price.toLocaleString()}P
                    </div>
                  </div>
                </div>

                {item.paymentState === "SOLD_OUT" ? (
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: "var(--color-linen-beige)",
                      fontSize: 12.5,
                      color: "var(--color-charcoal-stone)",
                    }}
                  >
                    거래 완료 · 입양자 @{item.receipt?.buyerUsername}
                  </div>
                ) : isMine ? (
                  <button
                    className="btn-outline"
                    disabled={busy}
                    onClick={() => handleCancelAuction(item.id)}
                  >
                    내 매물 등록 취소
                  </button>
                ) : (
                  <button
                    className="btn-ink"
                    disabled={busy}
                    onClick={() => handleBuyAuction(item.id)}
                  >
                    {item.price.toLocaleString()}P 즉시 입양하기
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ================= GUILD VIEW =================
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="two-col-grid">
        <div className="pf-card">
          <h2 style={{ fontSize: 26 }}>고양이 길드 연맹</h2>
          <p style={{ margin: "6px 0 14px", fontSize: 14, color: "var(--color-slate-warm)" }}>
            길드에 가입하면 멤버들의 대표 고양이들이 하나의 <strong>길드 캣타워 SVG</strong>에 모여 산책하고, 주간 길드 기여도 랭킹 보상을 함께 노릴 수 있습니다!
          </p>

          {user && user.cats.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>길드 파견 고양이:</span>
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
                  className="btn-outline"
                  disabled={busy}
                  onClick={handleLeaveGuild}
                >
                  <LogOut size={14} /> 현재 길드 탈퇴
                </button>
              )}
            </div>
          )}
        </div>

        <form className="pf-card linen" onSubmit={handleCreateGuild}>
          <h3 style={{ fontSize: 20, marginBottom: 10 }}>
            <Plus size={18} style={{ verticalAlign: "middle", marginRight: 4 }} />
            새 고양이 길드 창설 (600P)
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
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
                style={{ flex: "1 1 180px", minWidth: 0 }}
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
                style={{ flex: "1 1 180px", minWidth: 0 }}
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
              className="btn-ink"
              disabled={busy || Boolean(user?.joinedGuildId)}
            >
              <Shield size={15} /> 600P로 길드 창설하기
            </button>
          </div>
        </form>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {guilds.map((g) => {
          const isMember = user?.joinedGuildId === g.id;
          return (
            <div key={g.id} className="pf-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <CatAvatar type={g.guildIcon} size={54} />
                  <div>
                    <h3 style={{ fontSize: 22 }}>{g.title}</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--color-slate-warm)" }}>
                      {g.body} · 멤버 {g.members.length}명 · 주간 합산 커밋{" "}
                      <strong>{g.totalContributions.toLocaleString()}</strong>
                    </p>
                  </div>
                </div>

                {isMember ? (
                  <span className="mention-chip">내 소속 길드 ✓</span>
                ) : (
                  <button
                    className="btn-ink"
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
                  border: "1px solid var(--color-sand-gray)",
                }}
              >
                <img
                  src={`/api/render/guild/${encodeURIComponent(g.id)}?v=${guildBust}`}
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
