import { AuthCard } from "@/app/auth/components/auth-card";
import { useTrainerVerificationStore } from "@/stores/trainer-verification.store";

// PLACEHOLDER for the next trainer onboarding step (out of scope for step 1).
// Reachable only after WhatsApp verification (see requireTrainerWhatsAppVerified).
export default function TrainerOnboardingPlaceholderPage() {
  const whatsappNumber = useTrainerVerificationStore((s) => s.whatsappNumber);
  return <AuthCard title="WhatsApp verified" description={`${whatsappNumber ?? ""} is verified. The next onboarding step is coming soon.`}>{null}</AuthCard>;
}
