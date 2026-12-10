"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[CareQueue global error]", error); }, [error]);
  return (
    <html lang="en">
      <body>
        <main className="error-page">
          <section className="card error-card" role="alert">
            <span className="eyebrow">CareQueue</span>
            <h1>We couldn’t load this page.</h1>
            <p>Try again.</p>
            {process.env.NODE_ENV === "development" && <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{error.message}</pre>}
            <button className="btn-primary" onClick={reset}>Try again</button>
          </section>
        </main>
      </body>
    </html>
  );
}
