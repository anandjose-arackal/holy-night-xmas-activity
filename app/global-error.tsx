"use client";

// Replaces Next's blank "This page couldn't load" so a family can screenshot the real error for us.
// Renders its own document: no globals.css, fonts or layout, so styles are inline.

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const e = error instanceof Error ? error : null;
  const details = [
    `Error: ${e ? `${e.name}: ${e.message}` : String(error)}`,
    e && "digest" in e && e.digest ? `Digest: ${e.digest}` : "",
    `Page: ${typeof location === "undefined" ? "" : location.href}`,
    `Time: ${new Date().toISOString()}`,
    `Browser: ${typeof navigator === "undefined" ? "" : navigator.userAgent}`,
    e?.stack ? `\n${e.stack.split("\n").slice(0, 6).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const btn = { padding: "12px 16px", borderRadius: 10, border: "1px solid #ccc", fontSize: 16, background: "#fff", color: "#111" };

  return (
    <html lang="en" translate="no">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#0f1b33", color: "#fff" }}>
        <title>Something went wrong</title>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: 24 }}>
          <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
          <p>Please take a screenshot of this screen and send it to your CML coordinator.</p>
          <pre
            style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 12, background: "#fff", color: "#111", padding: 12, borderRadius: 10, userSelect: "text" }}
          >
            {details}
          </pre>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button style={{ ...btn, background: "#f5c542", border: "none" }} onClick={() => retry()}>
              Try again
            </button>
            <button style={btn} onClick={() => navigator.clipboard?.writeText(details)}>
              Copy details
            </button>
            <button
              style={btn}
              onClick={() => {
                // Clears saved data incl. the sign-in; progress is on the server, so signing in again restores it.
                localStorage.clear();
                sessionStorage.clear();
                location.replace("/");
              }}
            >
              Reset app & sign in again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
