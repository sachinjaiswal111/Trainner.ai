#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

// Anchored to the project root, not cwd (cwd drifts with `cd` in tool calls).
const logFile = path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), "prompt-logs.txt");

let payload = "";
process.stdin.on("data", (chunk) => { payload += chunk; });
process.stdin.on("end", () => {
  try {
    const prompt = JSON.parse(payload).prompt || "";
    // Background task notifications re-enter via this hook - skip them.
    if (prompt.trim().startsWith("<task-notification>")) process.exit(0);
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] USER_MESSAGE\n${prompt}\n---\n`);
  } catch {
    // never block the prompt
  }
  process.exit(0);
});
process.on("error", () => process.exit(0));
