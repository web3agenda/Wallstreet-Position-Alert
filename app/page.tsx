export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, sans-serif",
        background: "#0a0a0a",
        color: "#fafafa",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 480, padding: "2rem" }}>
        <h1 style={{ fontSize: "1.75rem", marginBottom: "0.75rem" }}>
          Wallstreet Alert
        </h1>
        <p style={{ color: "#a1a1aa", marginBottom: "1.5rem" }}>
          TradingView webhook → Africa&apos;s Talking SMS
        </p>
        <code
          style={{
            display: "inline-block",
            padding: "0.5rem 1rem",
            background: "#18181b",
            borderRadius: "0.5rem",
            fontSize: "0.875rem",
          }}
        >
          POST /api/webhook
        </code>
      </div>
    </main>
  );
}
