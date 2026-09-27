import type { SQSBatchItemFailure, SQSBatchResponse, SQSEvent } from "aws-lambda";
import { initTracing } from "@trainerr/tracing";
import { env } from "../config/env.config";

// Module scope runs once per cold start. Lambda invokes THIS file directly, so
// every other import here must stay TYPE-ONLY or DYNAMIC - a static value
// import of anything that pulls in express/winston/undici would be hoisted
// above initTracing() and silently break auto-instrumentation.
initTracing({
  service: env.OTEL_SERVICE_NAME,
  serviceNamespace: env.OTEL_SERVICE_NAMESPACE,
  deploymentEnvironment: env.OTEL_DEPLOYMENT_ENVIRONMENT,
  otlpEndpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
  spanProcessorMode: "simple", // REQUIRED for Lambda (environment freezes)
});

let isDalInitialized = false;

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const [{ initDal }, { processMessage }, { logger }] = await Promise.all([
    import("@trainerr/dal"),
    import("../consumer/process-message"),
    import("../logger"),
  ]);

  if (!isDalInitialized) {
    initDal(env.DATABASE_URL); // NO pool option - one connection per invocation
    isDalInitialized = true;
  }

  const failures: SQSBatchItemFailure[] = [];
  for (const record of event.Records) {
    try {
      await processMessage(JSON.parse(record.body) as unknown, record.messageId);
    } catch (error) {
      logger.error("lambda handler: record failed", { messageId: record.messageId, error });
      // Report only the failed record(s), so a poison message doesn't force
      // its batch-mates to be retried too.
      failures.push({ itemIdentifier: record.messageId });
    }
  }
  return { batchItemFailures: failures };
};
