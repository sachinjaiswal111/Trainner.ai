import { Button, IconArrowRight, IconSearch, IconSparkles } from "@trainerr/ui";
import { useNavigate } from "react-router-dom";
import { ROUTE_PATHS } from "../../../routes/route-paths";

// Landing-page hero. Static UI only: the CTAs have no behavior wired up yet.
export function HeroSection() {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden bg-[#F9F9FB]">
      {/* Soft lavender glow behind the top of the section. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_40%_60%_at_50%_0%,#E6E1FD_0%,rgba(230,225,253,0.45)_45%,rgba(249,249,251,0)_100%)]"
      />

      <div className="relative mx-auto flex max-w-[1440px] flex-col items-center px-4 pt-14 pb-20 text-center sm:px-9 sm:pt-[70px] sm:pb-[120px]">
        {/* Eyebrow badge. */}
        <span className="inline-flex h-8 items-center gap-2 rounded-full bg-[#E9E6FC] px-4 text-xs font-semibold text-[#5B3FE8] uppercase sm:h-[38px] sm:gap-2.5 sm:px-[18px] sm:text-[15px]">
          <IconSparkles aria-hidden="true" className="size-4 sm:size-[18px]" />
          The right training starts here
        </span>

        {/* Headline: forced break after "trainers"; the purple phrase may wrap on
            narrow screens. Fluid size (8vw, capped at 60px) keeps each line on one
            row from 360px up; fixed 80px on desktop. */}
        <h1 className="mt-6 text-[clamp(1.75rem,8vw,3.75rem)] leading-[1.08] font-bold tracking-[-0.025em] text-[#0F1222] sm:mt-7 lg:text-[80px] lg:leading-[1.06]">
          Where great trainers
          <br />
          meet <span className="text-[#5B3FE8]">the right colleges.</span>
        </h1>

        {/* Supporting copy: the manual line break only applies from md up. */}
        <p className="mt-5 max-w-[560px] text-base leading-[1.7] text-[#4B4F5C] sm:mt-6 sm:text-xl sm:leading-[1.75]">
          Build a verified trainer profile in minutes, or discover
          <br className="hidden md:block" /> trusted experts ready to deliver your next programme.
        </p>

        {/* CTAs: full-width stacked on mobile, side by side from sm up. */}
        <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:mt-11 sm:w-auto sm:flex-row sm:items-center sm:gap-3.5">
          <Button
            type="button"
            className="h-[52px] gap-3 rounded-[10px] bg-[#5B3FE8] px-[30px] text-[17px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(91,63,232,0.45)] hover:bg-[#4F34D9] has-[>svg]:px-[30px] sm:h-[60px]"
            onClick={()=>navigate(ROUTE_PATHS.TRAINER_ONBOARDING)}
          >
            Register as a trainer
            <IconArrowRight aria-hidden="true" className="size-[18px]" />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-[52px] gap-2.5 rounded-[10px] border-zinc-200 bg-white px-[30px] text-[17px] font-medium text-zinc-900 shadow-sm hover:bg-zinc-50 has-[>svg]:px-[30px] sm:h-[60px]"
          >
            <IconSearch aria-hidden="true" className="size-[18px]" />
            Find a trainer
          </Button>
        </div>

        {/* Trust line under the CTAs. */}
        <p className="mt-6 text-balance text-[13px] text-[#5A5E6B] sm:text-[15px]">
          Free for trainers · Human-verified profiles · Direct college enquiries
        </p>
      </div>
    </section>
  );
}
