import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { meQuery } from "@/api/auth/me.queries";
import { queryClient } from "@/lib/query-client";
import { endSession } from "@/lib/session";

// createBrowserRouter fires the initial route's loaders AS SOON AS IT IS
// CONSTRUCTED, so the session must be settled BEFORE the router module loads.
// The session is the httpOnly cookie: one GET /user/auth/me says who is signed in
// (role + onboarding step) or null. Then App (and the router) is dynamically
// imported, so every guard reads a settled /user/auth/me from the cache.
async function bootstrap() {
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
