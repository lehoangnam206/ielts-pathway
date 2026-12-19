"use client";

/** Catches errors thrown in the root layout (e.g. the database has not been created yet). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#F8FAFC", color: "#0F172A", margin: 0 }}>
        <div style={{ maxWidth: 560, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>IELTS Pathway could not start</h1>
          <p style={{ color: "#64748B", fontSize: 14, lineHeight: 1.6 }}>
            This usually means the database has not been set up yet. In the project folder run:
          </p>
          <pre
            style={{
              textAlign: "left",
              background: "#0F172A",
              color: "#E2E8F0",
              padding: 16,
              borderRadius: 8,
              fontSize: 13,
              overflowX: "auto",
            }}
          >
            {"cp .env.example .env\nnpx prisma db push\nnpx prisma db seed\nnpm run dev"}
          </pre>
          <p style={{ color: "#94A3B8", fontSize: 12 }}>{error.message}</p>
          <button
            onClick={reset}
            style={{ marginTop: 12, background: "#4F46E5", color: "white", border: 0, borderRadius: 6, padding: "10px 18px", cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
