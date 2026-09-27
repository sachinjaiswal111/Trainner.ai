import { context, propagation, type Context } from "@opentelemetry/api";

// Propagates a trace across an async boundary (SQS): the producer injects into
// a carrier that travels with the message, and the consumer extracts it and
// runs inside it, so producer → queue → consumer is ONE trace.
export function injectTraceContext(carrier: Record<string, string>): void {
  propagation.inject(context.active(), carrier);
}

export function extractTraceContext(carrier: Record<string, string>): Context {
  return propagation.extract(context.active(), carrier);
}

export function runInTraceContext<T>(carrier: Record<string, string> | undefined, fn: () => T): T {
  return carrier ? context.with(extractTraceContext(carrier), fn) : fn();
}
