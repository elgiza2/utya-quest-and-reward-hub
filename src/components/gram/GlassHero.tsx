import horseArt from "@/assets/nft/poster-horse-1.webp.asset.json";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";

export type GlassHeroApi = { spin: (quarterTurns: number) => void };

export function GlassHero({ onStart }: { onStart: () => void }) {
  return (
    <section className="gh gh-horse isolate" aria-label="70s horse">
      <img
        src={horseArt.url}
        alt="Elegant onyx horse with golden details"
        className="absolute inset-0 h-full w-full object-contain object-right"
        fetchPriority="high"
      />
      <div className="horse-text-shade absolute inset-0" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col items-start justify-between p-6 sm:p-10">
        <div className="flex w-full items-center justify-between border-b border-foreground/30 pb-4">
          <span className="font-display text-3xl font-semibold text-primary">70s</span>
          <span className="text-xs font-medium text-foreground">STONE / X EMPIRE</span>
        </div>
        <div className="mb-5 mt-auto">
          <h1 className="font-display text-5xl font-semibold leading-tight text-foreground sm:text-7xl">
            Ride.<br />Play.<br /><span className="text-primary">Earn.</span>
          </h1>
          <p className="mt-4 text-lg text-foreground">Mine Your <strong className="text-primary">X</strong></p>
        </div>
        <Button variant="outline" className="h-12 gap-6 border-primary bg-background/80 text-foreground" onClick={onStart}>
          Start mining <ArrowUpRight className="size-4 text-primary" />
        </Button>
      </div>
    </section>
  );
}