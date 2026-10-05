import type { ComponentType, SVGProps } from "react";
import { IconCircleCheck, IconEyeOff, IconHandshake, IconSparkles } from "@trainerr/ui";

/**
 * Presents the key privacy, credibility, administration and matching
 * benefits for trainers.
 */

type Benefit = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
};

const BENEFITS: Benefit[] = [
  {
    icon: IconEyeOff,
    title: "Your details stay private",
    description:
      "Your phone number and email are never shown publicly. Colleges reach you through our coordinators.",
  },
  {
    icon: IconCircleCheck,
    title: "Credibility built in",
    description: "Verification gives colleges more confidence in your experience, references, and credentials.",
  },
  {
    icon: IconSparkles,
    title: "Less admin, better profile",
    description: "AI turns the information you already have into a clear profile designed to be discovered.",
  },
  {
    icon: IconHandshake,
    title: "Relevant introductions",
    description: "Connect with colleges looking for the subjects, skills, and availability you actually offer.",
  },
];

export function TrainerBenefitsSection() {
  return (
    <section id="why-trainerrs" aria-labelledby="benefits-heading" className="scroll-mt-4 bg-[#F9F9FB]">
      {/* Intro and card grid sit side by side from xl up and stack below it;
          the 2×2 grid itself holds from sm up, so tablets still get two columns. */}
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-20 sm:px-9 sm:py-28 xl:grid-cols-[minmax(0,1fr)_minmax(0,650px)] xl:gap-12">
        <div className="max-w-[460px]">
          <p className="text-xs font-semibold tracking-wide text-[#5B3FE8] uppercase">Why trainers choose us</p>
          <h2
            id="benefits-heading"
            className="mt-3 max-w-[400px] text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-[#0F1222] sm:text-[44px] lg:text-[48px]"
          >
            Be seen for the work you do best
          </h2>
          <p className="mt-5 text-base leading-[1.75] text-[#4B4F5C]">
            Trainerrs.ai makes your experience easier to understand, trust, and act on.
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="rounded-lg border border-zinc-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_24px_-14px_rgba(16,24,40,0.14)] sm:p-7"
            >
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-xl bg-[#EEEBFD] text-[#5B3FE8]"
              >
                <Icon className="size-5" />
              </span>
              <h3 className="mt-6 text-[17px] font-semibold text-[#0F1222] sm:mt-8">{title}</h3>
              <p className="mt-3 text-sm leading-[1.65] text-[#5A5E6B]">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
