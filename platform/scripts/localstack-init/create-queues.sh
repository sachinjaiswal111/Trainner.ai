#!/bin/sh
# Runs once LocalStack's SQS is ready. Mirrors the CDK stack: queue + DLQ.
set -e

DLQ_URL=$(awslocal sqs create-queue --queue-name trainer-events-dlq --query 'QueueUrl' --output text)
DLQ_ARN=$(awslocal sqs get-queue-attributes --queue-url "$DLQ_URL" --attribute-names QueueArn --query 'Attributes.QueueArn' --output text)

awslocal sqs create-queue --queue-name trainer-events-queue \
  --attributes "{\"RedrivePolicy\":\"{\\\"deadLetterTargetArn\\\":\\\"$DLQ_ARN\\\",\\\"maxReceiveCount\\\":\\\"5\\\"}\"}"
