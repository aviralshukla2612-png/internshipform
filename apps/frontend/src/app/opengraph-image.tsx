import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Emperor Smart Solutions — Full-Stack, Mobile & AI Engineering Internship (₹30,000 All-Inclusive, Apply Free ₹0, Navrangpura, Ahmedabad)";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "radial-gradient(circle at 85% 20%, rgba(37, 99, 235, 0.32), transparent 48%), radial-gradient(circle at 20% 85%, rgba(16, 185, 129, 0.24), transparent 45%), linear-gradient(135deg, #020306 0%, #050a14 52%, #000000 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {/* Top Row: Brand + Free Apply Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #2563EB, #38BDF8)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: "24px",
                color: "#ffffff",
              }}
            >
              E
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 900,
                  letterSpacing: "-0.02em",
                  color: "#ffffff",
                }}
              >
                Emperor Smart Solutions
              </span>
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#38BDF8",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                }}
              >
                NAVRANGPURA, AHMEDABAD
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 24px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.16)",
              border: "2px solid rgba(52, 211, 153, 0.5)",
              color: "#34D399",
              fontSize: "20px",
              fontWeight: 900,
            }}
          >
            APPLY FREE (Rs. 0)
          </div>
        </div>

        {/* Center Hero Headline + Price */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "62px",
              fontWeight: 900,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
            }}
          >
            <span>FULL-STACK, MOBILE</span>
            <span style={{ color: "#38BDF8" }}>&amp; AI INTERNSHIP</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#D4D4D8",
              letterSpacing: "0.08em",
            }}
          >
            <span>MERN</span>
            <span style={{ color: "#3F3F46" }}>|</span>
            <span>FLUTTER</span>
            <span style={{ color: "#3F3F46" }}>|</span>
            <span>NEXT.JS</span>
            <span style={{ color: "#3F3F46" }}>|</span>
            <span>AI &amp; ML</span>
            <span style={{ color: "#3F3F46" }}>|</span>
            <span>PYTHON</span>
            <span style={{ color: "#3F3F46" }}>|</span>
            <span>DOCKER</span>
          </div>
        </div>

        {/* Bottom Pricing + Value Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "22px 32px",
            borderRadius: "20px",
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            <span style={{ fontSize: "40px", fontWeight: 900, color: "#FFFFFF", lineHeight: 1.05 }}>
              Rs. 30,000
            </span>
            <span style={{ fontSize: "15px", fontWeight: 600, color: "#A1A1AA" }}>
              All-Inclusive (Post-Selection)
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
              fontSize: "18px",
              fontWeight: 700,
              color: "#E4E4E7",
            }}
          >
            <span>Live Projects</span>
            <span style={{ color: "#38BDF8" }}>|</span>
            <span>Verified Certificate &amp; LOR</span>
            <span style={{ color: "#38BDF8" }}>|</span>
            <span>Job Placement Help</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
