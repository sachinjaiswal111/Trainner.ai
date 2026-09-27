import * as path from "node:path";
import { Duration, Stack, type StackProps } from "aws-cdk-lib";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import type { Construct } from "constructs";

// Do NOT set AWS_REGION (Lambda-reserved - deploy fails), AWS_ACCESS_KEY_ID /
// AWS_SECRET_ACCESS_KEY (injected from the function's IAM role), or
// AWS_ENDPOINT_URL_OVERRIDE (LocalStack only).
const REQUIRED_ENV = ["DATABASE_URL", "API_BASE_URL", "SERVICE_COMMUNICATION_SECRET", "OTEL_SERVICE_NAME"] as const;

export class SearchServiceWorkerStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
    for (const key of REQUIRED_ENV) {
      if (!process.env[key]) throw new Error(`${key} must be set before cdk synth/deploy`);
    }

    const dlq = new sqs.Queue(this, "TrainerEventsDlq", { queueName: "trainer-events-dlq" });
    const queue = new sqs.Queue(this, "TrainerEventsQueue", {
      queueName: "trainer-events-queue",
      visibilityTimeout: Duration.seconds(180), // ~6x the Lambda timeout (AWS guidance)
      deadLetterQueue: { queue: dlq, maxReceiveCount: 5 },
    });

    // Plain lambda.Function over the pre-built tsup output (NOT NodejsFunction):
    // one build pipeline (`pnpm build`), not tsup + CDK's own esbuild.
    const fn = new lambda.Function(this, "SearchServiceWorkerHandler", {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: "handler.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../../dist/lambda")),
      memorySize: 256,
      timeout: Duration.seconds(30),
      environment: {
        APP_ENV: "production",
        SQS_QUEUE_URL: queue.queueUrl,
        ...Object.fromEntries(REQUIRED_ENV.map((k) => [k, process.env[k] as string])),
      },
    });

    fn.addEventSource(new SqsEventSource(queue, { batchSize: 1, reportBatchItemFailures: true }));
  }
}
