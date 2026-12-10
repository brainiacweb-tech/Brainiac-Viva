import { ImageResponse } from "next/og";

export const runtime = "edge";

/** Share card. Only the score and grade, never anything from the student's project. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const score = Math.max(0, Math.min(100, Number.parseInt(url.searchParams.get("s") ?? "", 10) || 0));
  const grade = /^[A-F]$/.test(url.searchParams.get("g") ?? "") ? url.searchParams.get("g")! : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(ellipse 90% 70% at 50% 0%, #5a1328 0%, #121214 70%)",
          color: "#FAF7F2",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#6E1630", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", width: 30, height: 22, borderRadius: 7, background: "#F2A900" }} />
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>Brainiac Viva</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#d9d2c7" }}>I scored</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
            <div style={{ display: "flex", fontSize: 220, fontWeight: 800, lineHeight: 1, color: "#F2A900" }}>{score}</div>
            <div style={{ display: "flex", fontSize: 56, color: "#d9d2c7", marginBottom: 28 }}>/100</div>
            {grade && (
              <div style={{ display: "flex", marginLeft: 24, marginBottom: 34, padding: "8px 28px", borderRadius: 999, background: "#6E1630", fontSize: 48, fontWeight: 700 }}>
                {`Grade ${grade}`}
              </div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: 40, color: "#d9d2c7" }}>in my mock project defense</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#b9b1a6" }}>
          <div>Rehearse your defense before the panel does.</div>
          <div>A BrainiacTech Hub product</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
