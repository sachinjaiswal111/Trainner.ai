import "dotenv/config";
import { App } from "aws-cdk-lib";
import { SearchServiceWorkerStack } from "../lib/worker-stack";

new SearchServiceWorkerStack(new App(), "SearchServiceWorkerStack");
