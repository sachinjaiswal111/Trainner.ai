import { SQSClient, SendMessageCommand, ReceiveMessageCommand, DeleteMessageCommand } from "@aws-sdk/client-sqs";

export interface SqsClientConfig {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  // LocalStack only - absent in production so the SDK talks to real AWS.
  endpointOverride?: string;
}

export function createSqsClient(config: SqsClientConfig): SQSClient {
  return new SQSClient({
    region: config.region,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    ...(config.endpointOverride ? { endpoint: config.endpointOverride } : {}),
  });
}

export async function sendMessage(client: SQSClient, queueUrl: string, body: unknown): Promise<void> {
  await client.send(new SendMessageCommand({ QueueUrl: queueUrl, MessageBody: JSON.stringify(body) }));
}

export interface ReceiveMessagesOptions { maxNumberOfMessages?: number; waitTimeSeconds?: number }
export interface ReceivedSqsMessage { messageId: string; receiptHandle: string; body: string }

// Returns raw body strings - callers own parsing/validation.
export async function receiveMessages(
  client: SQSClient,
  queueUrl: string,
  options: ReceiveMessagesOptions = {},
): Promise<ReceivedSqsMessage[]> {
  const result = await client.send(new ReceiveMessageCommand({
    QueueUrl: queueUrl,
    MaxNumberOfMessages: options.maxNumberOfMessages,
    WaitTimeSeconds: options.waitTimeSeconds,
  }));
  return (result.Messages ?? [])
    .filter((m) => !!m.MessageId && !!m.ReceiptHandle && !!m.Body)
    .map((m) => ({ messageId: m.MessageId!, receiptHandle: m.ReceiptHandle!, body: m.Body! }));
}

export async function deleteMessage(client: SQSClient, queueUrl: string, receiptHandle: string): Promise<void> {
  await client.send(new DeleteMessageCommand({ QueueUrl: queueUrl, ReceiptHandle: receiptHandle }));
}
