import { z } from "zod";

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().trim().min(1), // e.g. http://localhost:4000/api/v1
});

// Parses eagerly at module load - a missing var fails loudly at startup.
const parsed = envSchema.parse(import.meta.env);

export const env = {
  // In dev, go through the same-origin Vite proxy (vite.config.ts server.proxy).
  VITE_API_BASE_URL: import.meta.env.DEV ? "/api/v1" : parsed.VITE_API_BASE_URL,
};
