import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { refreshSession } from "@/api/auth/refresh.api";
import { useAuthStore } from "@/stores/auth.store";

// createBrowserRouter fires the initial route's loaders AS SOON AS IT IS
// CONSTRUCTED, so the session must be settled BEFORE the router module loads.
// The access token is memory-only, so a reload restores the session by
// exchanging the httpOnly refresh cookie. Then App (and the router) is
// dynamically imported, so every guard reads a settled store.
async function bootstrap() {
  try {
    const { data } = await refreshSession();
    useAuthStore.getState().setSession(data.data);
  } catch {
    useAuthStore.getState().clearSession();
  }

  const { default: App } = await import("./App");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
