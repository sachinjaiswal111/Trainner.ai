// import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "./component/Navbar";
import { HeroSection } from "./component/HeroSection";
import { AudienceSection } from "./component/AudienceSection";
import { TrainerJourneySection } from "./component/TrainerJourneySection";
import { TrainerBenefitsSection } from "./component/TrainerBenefitsSection";
import { BottomHeroSection } from "./component/BottomHeroSection";
import { Footer } from "@/components/Footer";
// import { Hero } from "@/components/landing/hero";
// import { Pathways } from "@/components/landing/pathways";
// import { Process } from "@/components/landing/process";
// import { Benefits } from "@/components/landing/benefits";
// import { FinalCta } from "@/components/landing/final-cta";
// import { Footer } from "@/components/landing/footer";

// export const Route = createFileRoute("/")({
//   head: () => ({
//     meta: [
//       { title: "Trainerrs.ai — Find trusted trainers and training opportunities" },
//       { name: "description", content: "Trainerrs.ai connects colleges with verified professional trainers and helps trainers turn their experience into new opportunities." },
//       { property: "og:title", content: "Trainerrs.ai — Trainers and colleges, connected" },
//       { property: "og:description", content: "Create a verified trainer profile or discover trusted experts for your next programme." },
//       { property: "og:type", content: "website" },
//       { name: "twitter:card", content: "summary_large_image" },
//     ],
//   }),
//   component: Index,
//
function LandingPage () {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <AudienceSection />
        <TrainerJourneySection />
        <TrainerBenefitsSection />
        <BottomHeroSection />
      </main>
      <Footer />
      {/* <main>
        <Pathways />
        <Process />
        <Benefits />
        <FinalCta />
      </main>
      <Footer /> */}
    </>
  );
}

export default LandingPage;