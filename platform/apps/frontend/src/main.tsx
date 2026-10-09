import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { devSignInAs } from "@/dummyapi/auth/auth.dummy";
import { meQuery } from "@/api/auth/me.queries";
import { queryClient } from "@/lib/query-client";
import { endSession } from "@/lib/session";

// createBrowserRouter fires the initial route's loaders AS SOON AS IT IS
// CONSTRUCTED, so the session must be settled BEFORE the router module loads.
// The session is the httpOnly cookie: one GET /auth/me says who is signed in
// (role + onboarding step) or null. Then App (and the router) is dynamically
// imported, so every guard reads a settled /auth/me from the cache.
async function bootstrap() {
  // Dev: /?as=buyer | admin | trainer-done signs in as a seeded dummy account.
  if (import.meta.env.DEV) devSignInAs(new URLSearchParams(window.location.search).get("as"));

  try {
    await queryClient.fetchQuery(meQuery);
  } catch {
    endSession(); // backend unreachable etc. -> treat as signed out
  }

  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
