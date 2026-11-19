import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import {
  BatchSpanProcessor, ConsoleSpanExporter, SimpleSpanProcessor,
  type SpanExporter, type SpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import {
  BatchLogRecordProcessor, SimpleLogRecordProcessor,
  type LogRecordExporter, type LogRecordProcessor,
} from "@opentelemetry/sdk-logs";
import { defaultResource, resourceFromAttributes } from "@opentelemetry/resources";
import { ATTR_SERVICE_NAME, ATTR_SERVICE_NAMESPACE } from "@opentelemetry/semantic-conventions";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
// @opentelemetry/winston-transport is a dependency but never imported:
// instrumentation-winston require()s it internally to forward logs to OTLP.

// Not stabilized yet (only in semantic-conventions/incubating, which
// moduleResolution "node" can't resolve) - the key itself is stable.
const ATTR_DEPLOYMENT_ENVIRONMENT = "deployment.environment";

let currentSdk: NodeSDK | undefined;

export interface InitTracingOptions {
  service: string;
  serviceNamespace?: string;
  deploymentEnvironment?: string;
  // Unset → ConsoleSpanExporter (spans print to stdout): works with zero infra.
  otlpEndpoint?: string;
  // Only used when otlpEndpoint is unset. false = spans are not exported anywhere.
  // Why: the console exporter prints ~40 KB per request; on a Windows terminal that
  // blocks stdout and freezes the whole event loop. Default true (old behaviour).
  consoleSpans?: boolean;
  // "batch" (default) for long-running servers. "simple" is REQUIRED for
  // Lambda, whose environment freezes between invocations.
  spanProcessorMode?: "batch" | "simple";
}

// Disable every auto-instrumentation we don't use (startup time / bundle size).
// Kept: http, express, winston, aws-sdk, aws-lambda, undici.
const DISABLED_AUTO_INSTRUMENTATIONS = [
  "amqplib", "bunyan", "cassandra-driver", "connect", "cucumber", "dataloader",
  "dns", "generic-pool", "graphql", "grpc", "hapi", "ioredis", "kafkajs", "knex",
  "koa", "lru-memoizer", "memcached", "mongodb", "mongoose", "mysql2", "mysql",
  "nestjs-core", "net", "openai", "oracledb",
  // We use the `postgres` driver, not `pg` - this one would instrument nothing.
  "pg",
  "pino", "redis", "restify", "router", "runtime-node", "socket.io", "tedious",
] as const;

// MUST run before anything in the process require()s express/http/winston.
// OTel patches modules at require() time; instrumenting an already-loaded
// module is a SILENT no-op. Call only from a dedicated entrypoint file.
export function initTracing(options: InitTracingOptions): NodeSDK {
  const exportToConsole = !options.otlpEndpoint && options.consoleSpans !== false;
  const exporter: SpanExporter | undefined = options.otlpEndpoint
    ? new OTLPTraceExporter({ url: `${options.otlpEndpoint}/v1/traces` })
    : exportToConsole
      ? new ConsoleSpanExporter()
      : undefined;

  // No exporter -> no processor: spans (and trace-context propagation, e.g. into SQS
  // messages) still work, they are just not printed or sent.
  const spanProcessors: SpanProcessor[] = exporter
    ? [options.spanProcessorMode === "simple" ? new SimpleSpanProcessor(exporter) : new BatchSpanProcessor(exporter)]
    : [];

  // No console fallback for logs - winston already prints to stdout.
  const logRecordProcessors: LogRecordProcessor[] = [];
  if (options.otlpEndpoint) {
    const logExporter: LogRecordExporter = new OTLPLogExporter({ url: `${options.otlpEndpoint}/v1/logs` });
    logRecordProcessors.push(
      options.spanProcessorMode === "simple"
        ? new SimpleLogRecordProcessor({ exporter: logExporter })
        : new BatchLogRecordProcessor({ exporter: logExporter }),
    );
  }

  const sdk = new NodeSDK({
    resource: defaultResource().merge(
      resourceFromAttributes({
        [ATTR_SERVICE_NAME]: options.service,
        ...(options.serviceNamespace && { [ATTR_SERVICE_NAMESPACE]: options.serviceNamespace }),
        ...(options.deploymentEnvironment && { [ATTR_DEPLOYMENT_ENVIRONMENT]: options.deploymentEnvironment }),
      }),
    ),
    spanProcessors,
    // An empty array is truthy and would register a processor-less global
    // LoggerProvider - pass undefined to stay a true no-op.
    logRecordProcessors: logRecordProcessors.length > 0 ? logRecordProcessors : undefined,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-winston": { disableLogSending: !options.otlpEndpoint },
        ...Object.fromEntries(
          DISABLED_AUTO_INSTRUMENTATIONS.map((name) => [`@opentelemetry/instrumentation-${name}`, { enabled: false }]),
        ),
      }),
    ],
  });

  sdk.start();
  currentSdk = sdk;
  return sdk;
}

// Called from each app's own SIGTERM/SIGINT handler. NOT registered as a
// signal listener here: this package must not decide when the process exits.
export async function shutdownTracing(): Promise<void> {
  await currentSdk?.shutdown().catch(() => undefined);
}
