import { redirect, type LoaderFunction } from "react-router-dom";
import { USER_ROLE, type UserRole } from "@trainerr/permissions";
import { ONBOARDING_FIRST_STEP, type Me } from "@trainerr/types";
import { meQuery } from "@/api/auth/me.queries";
import { isOnboardingComplete, onboardingStepPath } from "@/app/trainer-onboarding/onboarding-steps";
import { queryClient } from "@/lib/query-client";
import { ROUTE_PATHS } from "./route-paths";

// Where a signed-in user belongs, from GET /user/auth/me:
//  trainer -> onboarding step to resume, or the trainer home once finished (step > 7)
//  buyer   -> home, admins -> dashboard
export function homePathFor(me: Me): string {
  switch (me.role) {
    case USER_ROLE.TRAINER: {
      const step = me.onboardingStep ?? ONBOARDING_FIRST_STEP;
      return isOnboardingComplete(step) ? ROUTE_PATHS.TRAINER_HOME : onboardingStepPath(step);
    }
    case USER_ROLE.BUYER:
      return ROUTE_PATHS.HOME;
    case USER_ROLE.SUPER_ADMIN:
    case USER_ROLE.ADMIN:
    case USER_ROLE.VERIFIER:
      return ROUTE_PATHS.DASHBOARD;
    default:
      return assertNever(me.role); // adding a role without a home path = compile error
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled role: ${String(value)}`);
}

// /user/auth/me (cached since main.tsx / sign-in); null = signed out.
async function currentMe(): Promise<Me | null> {
  try {
    return await queryClient.ensureQueryData(meQuery);
  } catch {
    return null;
  }
}

// Signed out -> `signInPath`; wrong role -> that user's own home.
export function requireRole(roles: UserRole[], signInPath: string = ROUTE_PATHS.ROOT): LoaderFunction {
  return async () => {
    const me = await currentMe();
    if (!me) throw redirect(signInPath);
    if (!roles.includes(me.role)) throw redirect(homePathFor(me));
    return null;
  };
}

// Landing / sign-in pages: signed-in users go straight to their home.
export const redirectIfAuthenticated: LoaderFunction = async () => {
  const me = await currentMe();
  if (me) throw redirect(homePathFor(me));
  return null;
};

// Onboarding layout: signed out (step 1 signs you in) or an unfinished trainer.
// Anyone else (buyer, admin, finished trainer) -> their home.
export const requireOnboardingAccess: LoaderFunction = async () => {
  const me = await currentMe();
  if (!me) return null;
  if (me.role !== USER_ROLE.TRAINER || isOnboardingComplete(me.onboardingStep ?? ONBOARDING_FIRST_STEP)) {
    throw redirect(homePathFor(me));
  }
  return null;
};

// Furthest step the user may open = /user/auth/me onboardingStep (signed out -> step 1).
async function reachableOnboardingStep(): Promise<number> {
  const me = await currentMe();
  return me?.role === USER_ROLE.TRAINER ? (me.onboardingStep ?? ONBOARDING_FIRST_STEP) : ONBOARDING_FIRST_STEP;
}

// /trainer/onboarding -> the step the trainer is on now.
export const redirectToOnboardingStep: LoaderFunction = async () =>
  redirect(onboardingStepPath(await reachableOnboardingStep()));

// Step N opens only once the trainer has reached it; otherwise -> their current step.
// Step 1 is always open: signed out = registration form, signed in = their
// verified number + email (read-only). (Non-trainers never get here -
// requireOnboardingAccess sends them to their home.)
export function requireOnboardingStep(step: number): LoaderFunction {
  return async () => {
    if (step === ONBOARDING_FIRST_STEP) return null;
    const reachable = await reachableOnboardingStep();
    if (step > reachable) throw redirect(onboardingStepPath(reachable));
    return null;
  };
}

// Trainer home: only once onboarding is finished; anyone else -> their home.
export const requireOnboardingComplete: LoaderFunction = async () => {
  const me = await currentMe();
  if (!me) throw redirect(ROUTE_PATHS.ROOT);
  const done = me.role === USER_ROLE.TRAINER && isOnboardingComplete(me.onboardingStep ?? ONBOARDING_FIRST_STEP);
  if (!done) throw redirect(homePathFor(me));
  return null;
};
