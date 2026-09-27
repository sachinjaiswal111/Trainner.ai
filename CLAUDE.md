platform-backend       - Express + TypeScript + Drizzle + PostgreSQL (PB)
frontend               - React + Vite + TypeScript (admin console)
search-service-worker  - Express + TypeScript locally, AWS Lambda in production (SSLW, consumes SQS)
SQS                    - not an app: @trainerr/sqs + LocalStack (dev) + CDK (prod)

This is a pnpm monorepo rooted at platform/ (apps/ + packages/).

# Source-of-truth documents
- schema.js - the trainer DB schema. platform/packages/db mirrors it; any
  deviation is listed in the architecture skill ("Additions beyond schema.js").
- product-idea.txt - product scope.

# Architecture
Before implementing any code change in platform/, load the `/architecture`
skill (.claude/skills/architecture/SKILL.md). It is the canonical reference for
monorepo tooling, shared packages, the DB-access rule (only @trainerr/dal may
query the DB), and per-app folder structure. Update it whenever an
architecture decision changes.

# Shared FE/BE API Contracts
Request DTOs (Zod) and response entity types for every frontend<->api endpoint
are defined once in `@trainerr/types` and imported by both sides - never
hand-type a matching interface independently in the api or the frontend.

# Analyze Before Coding
For every request: first analyze it and the relevant code, then present the
best approach(es) with pros/cons. Ask for clarification when a requirement is
unclear. Reach alignment on the approach before implementing.

# Concise Responses
Answer and summarize briefly, with key pointers only.

# Prompt Logging
Every user message and every AskUserQuestion (question + selected option) is
logged to prompt-logs.txt via .claude/settings.json hooks
(.claude/hooks/log-prompt.js, .claude/hooks/log-question.js). Do not remove
these hooks without removing this note.

# Discussion Summaries
At the end of every conversation/implementation, write a summary to
discussion-summaries/<NN>-<DD>_<Mon>-<Short_Title>.txt (NN = next sequence number).

# Git
Never run `git add`, `git commit`, or `git push`. The user handles all git
staging, committing, and pushing.
