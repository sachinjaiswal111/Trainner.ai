import type { ComponentType, SVGProps } from "react";
import {
  IconCalendarCheck,
  IconFileEdit,
  IconShieldCheck,
  IconSparkles,
  IconUpload,
} from "@trainerr/ui";

/**
 * Presents the five-step trainer journey from existing professional
 * information (resume / LinkedIn) to a verified profile.
 */

type JourneyStep = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
};

const STEPS: JourneyStep[] = [
  { icon: IconUpload, title: "Share what you have", description: "Upload your resume or add your LinkedIn profile." },
  {
    icon: IconSparkles,
    title: "AI drafts your profile",
    description: "Your experience, subjects, and credentials are organised for you.",
  },
  {
    icon: IconFileEdit,
    title: "Review and fill gaps",
    description: "Confirm what is right and answer only what is missing.",
  },
  {
    icon: IconCalendarCheck,
    title: "Add availability",
    description: "Tell colleges where, when, and how you can train.",
  },
  {
    icon: IconShieldCheck,
    title: "Get verified",
    description: "A real coordinator reviews your profile before it goes live.",
  },
];

export function TrainerJourneySection() {
  return (
    <section id="how-it-works" aria-labelledby="journey-heading" className="scroll-mt-4 bg-[#F3F2FA]">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-9 sm:py-28">
        <div className="max-w-[600px]">
          <p className="text-xs font-semibold tracking-wide text-[#5B3FE8] uppercase">
            Built around what you already have
          </p>
          <h2
            id="journey-heading"
            className="mt-3 max-w-[520px] text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-[#0F1222] sm:text-[44px] lg:text-[48px]"
          >
            From resume to verified profile
          </h2>
          <p className="mt-5 text-base leading-[1.75] text-[#4B4F5C]">
            No long forms and no guesswork. Start with your existing experience and we guide the rest.
          </p>
        </div>

        {/* One bordered card split into steps. Below xl the steps become stacked
            rows (icon | text | number) instead of squeezing five columns; from xl
            up they are five columns with vertical dividers, as in the design.
            Grid areas let the same markup serve both arrangements. */}
        <ol className="mt-10 grid divide-y divide-zinc-200/80 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white sm:mt-12 xl:grid-cols-5 xl:divide-x xl:divide-y-0">
          {STEPS.map(({ icon: Icon, title, description }, index) => (
            <li
              key={title}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 p-5 [grid-template-areas:'icon_text_num'] sm:p-6 xl:content-start xl:grid-cols-[auto_minmax(0,1fr)] xl:gap-y-8 xl:p-7 xl:[grid-template-areas:'icon_num''text_text']"
            >
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-xl bg-[#EEEBFD] text-[#5B3FE8] [grid-area:icon]"
              >
                <Icon className="size-[18px]" />
              </span>
              <span className="pt-0.5 text-xs font-medium text-zinc-400 tabular-nums [grid-area:num] xl:justify-self-end xl:pt-3">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="[grid-area:text]">
                <h3 className="text-base font-semibold text-[#0F1222]">{title}</h3>
                <p className="mt-2 text-sm leading-[1.6] text-[#5A5E6B] xl:mt-3 xl:text-[13px]">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
