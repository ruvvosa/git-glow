import React, { useState } from "react";
import { Copy, Check, Code2, FileCode } from "lucide-react";
import { CAT_BY_TYPE, FarmBackground } from "../../shared/cats";
import { UserProfile } from "../types";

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
  const [mode, setMode] = useState<"LINE" | "FARM">("FARM");
  const [selectedPetId, setSelectedPetId] = useState<string>("");
  const [lineWidth, setLineWidth] = useState<number>(640);
  const [lineHeight, setLineHeight] = useState<number>(112);
  const [showLabel, setShowLabel] = useState<boolean>(true);
  const [previewTheme, setPreviewTheme] = useState<string>(
    user?.equippedBackground ?? "TWILIGHT_CLOUD"
  );
  const [copiedKey, setCopiedKey] = useState<string>("");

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

  const relativeUrl =
    mode === "LINE"
      ? `/api/render/line/${encodeURIComponent(activeUsername)}?${lineQuery.toString()}`
      : `/api/render/farm/${encodeURIComponent(activeUsername)}?theme=${encodeURIComponent(
          previewTheme
        )}`;

  const fullBadgeUrl = `${origin}${relativeUrl}`;

  const htmlSnippet =
    mode === "LINE"
      ? `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="${lineWidth}" height="${lineHeight}" alt="${activeUsername}'s GitGlow Cat" />\n</a>`
      : `<a href="${origin}">\n  <img src="${fullBadgeUrl}" width="760" height="300" alt="${activeUsername}'s GitGlow Cat Farm" />\n</a>`;

  const markdownSnippet = `[![${activeUsername}'s GitGlow Cats](${fullBadgeUrl})](${origin})`;

  function copyText(key: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div className="pf-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <h2 style={{ fontSize: 28 }}>GitHub README 동적 SVG 배지 스튜디오</h2>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--color-slate-warm)" }}>
              외부 스크립트 없이 순수 CSS <code>@keyframes</code>로 움직이는 실시간 고양이 SVG를 렌더링합니다.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className={mode === "FARM" ? "btn-ink" : "btn-outline"}
              onClick={() => setMode("FARM")}
            >
              🏡 Farm Mode (전체 고양이 농장)
            </button>
            <button
              className={mode === "LINE" ? "btn-ink" : "btn-outline"}
              onClick={() => setMode("LINE")}
            >
              🐾 Line Mode (한 줄 산책 고양이)
            </button>
          </div>
        </div>

        {/* Controls */}
        <div
          className="pf-card linen"
          style={{
            display: "flex",
            gap: 16,
            flexWrap: "wrap",
            alignItems: "flex-end",
            marginBottom: 20,
          }}
        >
          {mode === "LINE" ? (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>산책할 고양이</label>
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
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>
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
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>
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
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  paddingBottom: 6,
                }}
              >
                <input
                  type="checkbox"
                  checked={showLabel}
                  onChange={(e) => setShowLabel(e.target.checked)}
                />
                이름 · 레벨 태그 표시
              </label>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>배경 테마 미리보기</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {backgrounds.map((bg) => (
                  <button
                    key={bg.id}
                    className={previewTheme === bg.id ? "btn-ink" : "btn-outline"}
                    style={{ padding: "7px 13px", fontSize: 13 }}
                    onClick={() => setPreviewTheme(bg.id)}
                  >
                    {bg.nameKo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Rendered SVG Endpoint Preview */}
        <div
          style={{
            padding: 24,
            borderRadius: 16,
            background:
              mode === "LINE" ? "var(--color-parchment-cream)" : "#190922",
            border: "1px solid var(--color-sand-gray)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            overflowX: "auto",
          }}
        >
          <img
            src={`${relativeUrl}&cb=${farmCacheBust}`}
            alt="Live README SVG Badge Preview"
            style={{ maxWidth: "100%", height: "auto" }}
          />
        </div>

        {/* Snippet Copy Cards */}
        <div className="two-col-grid" style={{ marginTop: 20 }}>
          <div className="pf-card linen">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Code2 size={16} /> HTML 임베드 코드 (Line 모드 크기 지정 권장)
              </span>
              <button
                className="btn-ink"
                style={{ padding: "6px 12px", fontSize: 12.5 }}
                onClick={() => copyText("html", htmlSnippet)}
              >
                {copiedKey === "html" ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === "html" ? "복사됨!" : "복사"}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                background: "#ffffff",
                border: "1px solid var(--color-sand-gray)",
                fontSize: 12,
                overflowX: "auto",
              }}
            >
              {htmlSnippet}
            </pre>
          </div>

          <div className="pf-card linen">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <FileCode size={16} /> Markdown 코드 (README.md 바로 붙여넣기)
              </span>
              <button
                className="btn-lilac"
                style={{ padding: "6px 12px", fontSize: 12.5 }}
                onClick={() => copyText("md", markdownSnippet)}
              >
                {copiedKey === "md" ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === "md" ? "복사됨!" : "복사"}
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                background: "#ffffff",
                border: "1px solid var(--color-sand-gray)",
                fontSize: 12,
                overflowX: "auto",
              }}
            >
              {markdownSnippet}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
