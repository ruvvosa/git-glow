import React, { useEffect, useState } from "react";
import { Copy, Check, Code2, FileCode } from "lucide-react";
import { CAT_BY_TYPE, FarmBackground } from "../../shared/cats";
import { renderFarmModeSvg, renderLineModeSvg } from "../../shared/catSvg";
import { UserProfile, toSvgDataUri } from "../types";

interface Props {
  user: UserProfile | null;
  backgrounds: FarmBackground[];
  farmCacheBust: number;
}

export function ReadmeStudioSection({
  user,
  backgrounds,
  farmCacheBust,
}: Props) {
  const activeUsername = user?.username ?? "nyan-architect";
  const [mode, setMode] = useState<"FARM" | "LINE">("FARM");
  const [selectedPetId, setSelectedPetId] = useState<string>("");
  const [lineWidth, setLineWidth] = useState<number>(640);
  const [lineHeight, setLineHeight] = useState<number>(116);
  const [showLabel, setShowLabel] = useState<boolean>(true);
  const [previewTheme, setPreviewTheme] = useState<string>(
    user?.equippedBackground ?? "TWILIGHT_CLOUD"
  );
  const [copiedKey, setCopiedKey] = useState<string>("");

  useEffect(() => {
    if (user?.equippedBackground) {
      setPreviewTheme(user.equippedBackground);
    }
  }, [user?.equippedBackground]);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  const lineQuery = new URLSearchParams({
    width: String(lineWidth),
    height: String(lineHeight),
    label: String(showLabel),
  });
  if (selectedPetId) {
    lineQuery.set("petId", selectedPetId);
  }
  if (user?.renderToken) {
    lineQuery.set("s", user.renderToken);
  }

  const farmQuery = new URLSearchParams({
    theme: previewTheme,
  });
  if (user?.renderToken) {
    farmQuery.set("s", user.renderToken);
  }

  const relativeUrl =
    mode === "LINE"
      ? `/api/render/line/${encodeURIComponent(activeUsername)}?${lineQuery.toString()}`
      : `/api/render/farm/${encodeURIComponent(activeUsername)}?${farmQuery.toString()}`;

  const fullBadgeUrl = `${origin}${relativeUrl}`;

  const livePreviewSrc = (() => {
    if (!user) {
      return `${relativeUrl}&cb=${farmCacheBust}`;
    }
    if (mode === "LINE") {
      const selectedCat =
        user.cats.find((c) => c.id === selectedPetId) ??
        user.cats.find((c) => c.visible) ??
        user.cats[0];
      if (!selectedCat) return `${relativeUrl}&cb=${farmCacheBust}`;
      return toSvgDataUri(
        renderLineModeSvg({
          username: user.username,
          cat: selectedCat,
          width: lineWidth,
          height: lineHeight,
          showLabel,
        })
      );
    }
    return toSvgDataUri(
      renderFarmModeSvg({
        username: user.username,
        contributions: user.contributions,
        points: user.points,
        backgroundId: previewTheme,
        cats: user.cats,
      })
    );
  })();

  const htmlSnippet =
    mode === "LINE"
      ? `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="${lineWidth}" height="${lineHeight}" alt="${activeUsername}'s GitCat Line" />\n</a>`
      : `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="760" height="300" alt="${activeUsername}'s GitCat Sanctuary" />\n</a>`;

  const markdownSnippet = `[![${activeUsername}'s GitCat](${fullBadgeUrl})](${origin})`;

  function copyText(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  return (
    <div className="gp-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="gp-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 style={{ fontSize: 22 }}>GitHub README 실시간 배지 스튜디오</h2>
          <p className="gp-section-sub">
            프로필 README.md에 붙여넣으면 내 식빵냥들이 실시간 SVG 애니메이션으로 움직입니다.
          </p>
        </div>

        <div className="gp-segmented">
          <button
            type="button"
            className={`gp-seg-btn ${mode === "FARM" ? "active" : ""}`}
            onClick={() => setMode("FARM")}
          >
            Farm Mode · 전체 놀이터
          </button>
          <button
            type="button"
            className={`gp-seg-btn ${mode === "LINE" ? "active" : ""}`}
            onClick={() => setMode("LINE")}
          >
            Line Mode · 한 줄 산책
          </button>
        </div>
      </div>

      {/* Controls */}
      <div
        className="gp-card tinted"
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          alignItems: "flex-end",
          padding: "14px 18px",
        }}
      >
        {mode === "LINE" ? (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-secondary)" }}>
                산책할 고양이
              </label>
              <select
                className="pf-select"
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
              >
                <option value="">대표 고양이 (자동)</option>
                {user?.cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-secondary)" }}>
                가로 폭 ({lineWidth}px)
              </label>
              <input
                type="range"
                min={320}
                max={900}
                step={20}
                value={lineWidth}
                onChange={(e) => setLineWidth(Number(e.target.value))}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-secondary)" }}>
                세로 높이 ({lineHeight}px)
              </label>
              <input
                type="range"
                min={80}
                max={200}
                step={8}
                value={lineHeight}
                onChange={(e) => setLineHeight(Number(e.target.value))}
              />
            </div>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                paddingBottom: 6,
              }}
            >
              <input
                type="checkbox"
                checked={showLabel}
                onChange={(e) => setShowLabel(e.target.checked)}
              />
              이름 · 레벨 말풍선 표시
            </label>
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-secondary)" }}>
              배경 테마 미리보기
            </label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {backgrounds.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  className={previewTheme === bg.id ? "btn-coral" : "btn-outline"}
                  style={{ padding: "6px 13px", fontSize: 12.5 }}
                  onClick={() => setPreviewTheme(bg.id)}
                >
                  {bg.nameKo}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Preview Stage */}
      <div
        style={{
          padding: 20,
          borderRadius: 18,
          background: "var(--bg-tint)",
          border: "1.5px dashed var(--border-strong)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          overflowX: "auto",
        }}
      >
        <img
          src={livePreviewSrc}
          alt="Live GitCat README SVG Preview"
          style={{ maxWidth: "100%", height: "auto", display: "block" }}
        />
      </div>

      {/* Copy Snippets */}
      <div className="two-col-grid">
        <div className="gp-card tinted" style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontWeight: 700,
                fontSize: 13.5,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <FileCode size={15} color="#C45259" /> Markdown 코드 (README.md 바로 적용)
            </span>
            <button
              type="button"
              className="btn-coral"
              style={{ padding: "6px 13px", fontSize: 12 }}
              onClick={() => copyText("md", markdownSnippet)}
            >
              {copiedKey === "md" ? <Check size={13} /> : <Copy size={13} />}
              {copiedKey === "md" ? "복사 완료" : "복사"}
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              padding: 12,
              borderRadius: 12,
              background: "#ffffff",
              border: "1px solid var(--border-subtle)",
              fontSize: 12,
              overflowX: "auto",
            }}
          >
            {markdownSnippet}
          </pre>
        </div>

        <div className="gp-card tinted" style={{ padding: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontWeight: 700,
                fontSize: 13.5,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Code2 size={15} color="#C45259" /> HTML 코드 (가로·세로 크기 고정)
            </span>
            <button
              type="button"
              className="btn-lilac"
              style={{ padding: "6px 13px", fontSize: 12 }}
              onClick={() => copyText("html", htmlSnippet)}
            >
              {copiedKey === "html" ? <Check size={13} /> : <Copy size={13} />}
              {copiedKey === "html" ? "복사 완료" : "복사"}
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              padding: 12,
              borderRadius: 12,
              background: "#ffffff",
              border: "1px solid var(--border-subtle)",
              fontSize: 12,
              overflowX: "auto",
            }}
          >
            {htmlSnippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
