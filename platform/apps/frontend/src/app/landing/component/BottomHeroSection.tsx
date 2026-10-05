import { Button, IconArrowRight, IconSearch } from "@trainerr/ui";

/**
 * Closing call-to-action band that repeats the hero's two entry points on a
 * full-bleed brand-purple background. Static UI only: the CTAs have no
 * behavior wired up yet.
 */
export function BottomHeroSection() {
  return (
    <section aria-labelledby="bottom-hero-heading" className="bg-[#5B3FE8]">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center px-4 py-16 text-center sm:px-9 sm:py-20">
        <p className="text-xs font-semibold tracking-wide text-white/75 uppercase">Ready when you are</p>
        <h2
          id="bottom-hero-heading"
          className="mt-4 max-w-[500px] text-[32px] leading-[1.08] font-bold tracking-[-0.02em] text-white sm:text-[44px] lg:text-[48px] lg:leading-[1.04]"
        >
          Better matches begin with better profiles.
        </h2>
        <p className="mt-4 max-w-[560px] text-base leading-[1.75] text-white/85 sm:text-[15px]">
          Whether you deliver training or organise it, find your next opportunity on Trainerrs.ai.
        </p>

        {/* Same stacking rule as the hero CTAs: full-width on mobile, inline from sm up.
            Focus rings are white because the default ring disappears on purple. */}
        <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:mt-10 sm:w-auto sm:flex-row sm:items-center">
          <Button
            type="button"
            className="h-[52px] gap-2.5 rounded-lg bg-white px-7 text-[15px] font-medium text-[#0F1222] shadow-sm hover:bg-white/90 focus-visible:ring-white/60 has-[>svg]:px-7"
          >
            Register as a trainer
            <IconArrowRight aria-hidden="true" className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-[52px] gap-2.5 rounded-lg border-white/70 bg-transparent px-7 text-[15px] font-medium text-white shadow-none hover:bg-white/10 hover:text-white focus-visible:ring-white/60 has-[>svg]:px-7"
          >
            <IconSearch aria-hidden="true" className="size-4" />
            Find a trainer
          </Button>
        </div>
      </div>
    </section>
  );
}
