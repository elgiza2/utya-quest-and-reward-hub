import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useRef, useState } from "react";

const GlassHeroScene = lazy(() => import("./GlassHeroScene"));

export type GlassHeroApi = { spin: (quarterTurns: number) => void };

const LINES = ["Ride.", "Play.", "Earn."] as const;

/** Home hero: a draggable glass cube refracting the headline, with the page's main action on top. */
export function GlassHero({ onStart }: { onStart: () => void }) {
  const api = useRef<GlassHeroApi | null>(null);
  const [dot, setDot] = useState(1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const go = (next: number) => {
    const target = ((next % 3) + 3) % 3;
    api.current?.spin(next - dot);
    setDot(target);
  };
  return (
    <section className="gh">
      {failed ? (
        <div className="gh-fallback" aria-hidden="true">{LINES.join(" ")}</div>
      ) : (
        <ClientOnly fallback={null}>
          <Suspense fallback={null}>
            <GlassHeroScene lines={LINES} api={api} onReady={() => setReady(true)} onFail={() => setFailed(true)} />
          </Suspense>
        </ClientOnly>
      )}
      <div className="gh-ui">
        <h1 className="sr-only">STONE Miner — ride, play, earn</h1>
        <div className="gh-arrows">
          <button type="button" className="gh-arrow" aria-label="Rotate cube left" onClick={() => go(dot - 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className="gh-arrow" aria-label="Rotate cube right" onClick={() => go(dot + 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
        <nav className="gh-dots" aria-label="Cube sides">
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" className="gh-dot" data-active={i === dot} aria-label={`Side ${i + 1}`} aria-current={i === dot} onClick={() => go(i)} />
          ))}
        </nav>
        <p className="gh-tagline">Let&apos;s mine the<br />future of <strong>X Empire.</strong></p>
        <div className="gh-cta-row">
          <button type="button" className="gh-cta" onClick={onStart}>Start mining</button>
          <span className="gh-cta-line" />
          <span className="gh-count outline-numeral" aria-hidden="true">09</span>
        </div>
        {!failed && <div className="gh-loader" data-done={ready}>Loading model</div>}
      </div>
    </section>
  );
}
