import type { ComponentType, SVGProps } from "react";
import {
  Button,
  IconArrowRight,
  IconBadgeCheck,
  IconGraduationCap,
  IconListChecks,
  IconSearch,
  IconShieldCheck,
  IconSparkles,
  cn,
} from "@trainerr/ui";

// "Choose what brings you here" — one card per audience (trainers, colleges).
// Static UI only: the card CTAs have no behavior wired up yet.

type Feature = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
};

type Audience = {
  id: string;
  label: string;
  title: string;
  description: string;
  features: Feature[];
  cta: string;
  // Trainer CTA is the primary purple button; college CTA is the outline one,
  // mirroring the hero's button pair.
  ctaVariant: "primary" | "outline";
};

// Card content lives in data so both cards share one layout below.
const AUDIENCES: Audience[] = [
  {
    id: "trainers",
    label: "For trainers",
    title: "Turn your experience into opportunity",
    description:
      "Create one clear, verified profile that helps colleges understand your expertise and reach you through our team.",
    features: [
      {
        icon: IconSparkles,
        title: "AI builds your profile",
        description: "Share your resume or LinkedIn profile. We organise the details for you.",
      },
      {
        icon: IconShieldCheck,
        title: "Get human verified",
        description: "A coordinator reviews your experience before your profile goes live.",
      },
      {
        icon: IconGraduationCap,
        title: "Be found by colleges",
        description: "Receive relevant opportunities without publishing your private contact details.",
      },
    ],
    cta: "Create trainer profile",
    ctaVariant: "primary",
  },
  {
    id: "colleges",
    label: "For colleges",
    title: "Find expertise you can trust",
    description:
      "Search a growing network of verified trainers and quickly identify the right fit for your learners and programmes.",
    features: [
      {
        icon: IconSearch,
        title: "Search with confidence",
        description: "Explore trainers by subject, experience, location, and availability.",
      },
      {
        icon: IconBadgeCheck,
        title: "Review real experience",
        description: "See clear profiles backed by proof and professional references.",
      },
      {
        icon: IconListChecks,
        title: "Shortlist faster",
        description: "Spend less time sourcing and more time choosing the right expertise.",
      },
    ],
    cta: "Search trainers",
    ctaVariant: "outline",
  },
];

export function AudienceSection() {
  return (
    <section aria-labelledby="audience-heading" className="bg-[#F9F9FB]">
      <div className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-9 sm:pb-[120px]">
        {/* Section header: purple eyebrow + centered heading. The max-width makes
            the heading wrap as "Choose what brings you / here" on desktop. */}
        <div className="mx-auto max-w-[560px] text-center">
          <p className="text-[13px] font-semibold tracking-wide text-[#5B3FE8] uppercase sm:text-[15px]">
            One platform, two ways forward
          </p>
          <h2
            id="audience-heading"
            className="mt-4 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-[#0F1222] sm:text-[44px] lg:text-[48px]"
          >
            Choose what brings you here
          </h2>
        </div>

        {/* Cards: stacked on mobile/tablet, side by side from lg up. Equal
            height so both CTAs line up at the bottom. */}
        <div className="mt-10 grid gap-5 sm:mt-14 lg:grid-cols-2 lg:gap-6">
          {AUDIENCES.map((audience) => (
            <article
              key={audience.id}
              aria-labelledby={`audience-${audience.id}-title`}
              className="flex flex-col rounded-3xl border border-zinc-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.12)] sm:p-10"
            >
              {/* Card intro: audience label, title, description. */}
              <p className="text-[13px] font-semibold tracking-wide text-[#5B3FE8] uppercase">
                {audience.label}
              </p>
              <h3
                id={`audience-${audience.id}-title`}
                className="mt-3 text-2xl leading-[1.2] font-bold tracking-[-0.015em] text-[#0F1222] sm:text-[32px]"
              >
                {audience.title}
              </h3>
              <p className="mt-4 text-base leading-[1.65] text-[#4B4F5C] sm:text-[17px]">
                {audience.description}
              </p>

              {/* Feature rows: light-purple icon tile + title/description. */}
              <ul className="mt-8 space-y-6">
                {audience.features.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEEBFD] text-[#5B3FE8] sm:size-12"
                    >
                      <Icon className="size-5 sm:size-[22px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[#0F1222] sm:text-[17px]">{title}</p>
                      <p className="mt-1 text-[15px] leading-[1.6] text-[#4B4F5C]">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>

              {/* CTA pinned to the card bottom (mt-auto); full-width on mobile. */}
              <div className="mt-auto pt-10">
                <Button
                  type="button"
                  variant={audience.ctaVariant === "outline" ? "outline" : "default"}
                  className={cn(
                    "h-[52px] w-full gap-3 rounded-[10px] px-[30px] text-[17px] font-medium has-[>svg]:px-[30px] sm:w-auto",
                    audience.ctaVariant === "primary"
                      ? "bg-[#5B3FE8] text-white shadow-[0_6px_16px_-6px_rgba(91,63,232,0.45)] hover:bg-[#4F34D9]"
                      : "border-zinc-200 bg-white text-zinc-900 shadow-sm hover:bg-zinc-50",
                  )}
                >
                  {audience.cta}
                  <IconArrowRight aria-hidden="true" className="size-[18px]" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
