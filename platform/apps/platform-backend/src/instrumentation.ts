import { initTracing } from "@trainerr/tracing";
import { env } from "./config/env.config";

// initTracing() MUST run before express/http/winston are require()'d anywhere,
// or auto-instrumentation silently no-ops. A static `import "./server"` would
// be hoisted ABOVE this call, so server.ts is loaded via a genuinely deferred
// dynamic import. (env.config only pulls in dotenv + zod - safe to load first.)
initTracing({
  service: env.OTEL_SERVICE_NAME,
  serviceNamespace: env.OTEL_SERVICE_NAMESPACE,
  deploymentEnvironment: env.OTEL_DEPLOYMENT_ENVIRONMENT,
  otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
  consoleSpans: env.OTEL_CONSOLE_SPANS,
});

void import("./server");
