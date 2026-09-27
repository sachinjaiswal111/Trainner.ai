#!/usr/bin/env node
const fs = require("fs");
const path = require("path");

const logFile = path.join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), "prompt-logs.txt");

let payload = "";
process.stdin.on("data", (chunk) => { payload += chunk; });
process.stdin.on("end", () => {
  try {
    const data = JSON.parse(payload);
    let entry = `[${new Date().toISOString()}] QUESTION\n`;
    const questions = data.tool_input?.questions;
    const response = data.tool_response;
    if (Array.isArray(questions)) {
      for (const q of questions) {
        const text = q.question || "";
        entry += `Q: ${text}\n`;
        const selected = response?.answers?.[text] ?? response?.[text];
        if (selected) entry += `Selected: ${selected}\n`;
      }
    }
    if (!entry.includes("Selected:")) entry += `Response: ${JSON.stringify(response)}\n`;
    fs.appendFileSync(logFile, entry + "---\n");
  } catch {
    // never block tool execution
  }
  process.exit(0);
});
process.on("error", () => process.exit(0));
