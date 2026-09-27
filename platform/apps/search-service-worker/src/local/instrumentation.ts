import { initTracing } from "@trainerr/tracing";
import { env } from "../config/env.config";

// Same init-order rule as platform-backend: tracing first, then a genuinely
// deferred import of everything else.
initTracing({
  service: env.OTEL_SERVICE_NAME,
  serviceNamespace: env.OTEL_SERVICE_NAMESPACE,
  deploymentEnvironment: env.OTEL_DEPLOYMENT_ENVIRONMENT,
  otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
});

void import("./server");
