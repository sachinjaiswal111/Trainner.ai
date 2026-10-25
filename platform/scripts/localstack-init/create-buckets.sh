#!/bin/sh
# Runs once LocalStack is ready. Private uploads bucket (resumes, ...) - must
# match S3_BUCKET in apps/platform-backend/.env. LocalStack (community) keeps no
# data across restarts: the bucket is recreated here, uploaded files are gone.
set -e

awslocal s3 mb s3://trainerr-uploads
