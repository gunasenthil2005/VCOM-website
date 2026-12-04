#!/usr/bin/env node
/**
 * Pre-commit secret scan. Fails if a tracked-looking file contains something
 * shaped like a real credential. Run: npm run secrets:scan
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "coverage", "playwright-report", "test-results"]);
const SKIP_FILES = new Set(["package-lock.json"]);
const PATTERNS = [
  ["MongoDB URI with password", /mongodb(\+srv)?:\/\/[^<\s:@/]+:[^<\s@/]{6,}@/],
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["Private key block", /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["Resend API key", /re_[A-Za-z0-9]{20,}/],
  ["Twilio SID+token", /AC[a-f0-9]{32}/],
  ["Upstash token", /AX[A-Za-z0-9]{30,}=?/],
  ["Generic secret assignment", /(SECRET|TOKEN|API_KEY|PASSWORD)\s*=\s*["']?[A-Za-z0-9_\-+/]{24,}/],
];
const ALLOW = [/1x0000000000000000000000000000000AA/, /replace-with/, /test-(auth|otp)-secret/, /unit-test-secret/];

let findings = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || SKIP_FILES.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (st.size < 1_000_000) {
      const rel = relative(ROOT, p);
      if (/^\.env(\..*)?$/.test(name) && name !== ".env.example") {
        console.error(`✖ ${rel}: secret env file present in the project tree — make sure it is git-ignored`);
        continue;
      }
      const text = readFileSync(p, "utf8");
      text.split("\n").forEach((line, i) => {
        if (ALLOW.some((a) => a.test(line))) return;
        for (const [label, re] of PATTERNS) {
          if (re.test(line)) {
            findings++;
            console.error(`✖ ${rel}:${i + 1} looks like a ${label}`);
          }
        }
      });
    }
  }
}
walk(ROOT);
if (findings) {
  console.error(`\n${findings} potential secret(s) found.`);
  process.exit(1);
}
console.info("✔ No secrets found.");
