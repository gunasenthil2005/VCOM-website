/**
 * Lightweight, dependency-free strength estimate shared by the client meter and
 * the server. It rewards length and variety, and penalises well-known weak
 * patterns. It deliberately does NOT require specific character classes
 * (NIST SP 800-63B). Breach checking is done separately on the server.
 */
const COMMON = [
  "password", "passw0rd", "123456", "qwerty", "letmein", "welcome", "iloveyou", "admin",
  "monkey", "dragon", "football", "baseball", "abc123", "111111", "sunshine", "princess",
  "vcom", "login", "india", "master", "shadow", "superman", "trustno1",
];

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: string; feedback: string[] };

export function estimateStrength(pw: string, context: string[] = []): Strength {
  const feedback: string[] = [];
  if (!pw) return { score: 0, label: "Too short", feedback: ["Enter a password."] };
  const lower = pw.toLowerCase();

  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  const unique = new Set(pw).size;
  let bits = Math.log2(Math.max(pool, 1)) * Math.min(pw.length, unique * 2.5);

  if (COMMON.some((w) => lower.includes(w))) {
    bits -= 25;
    feedback.push("Avoid common words like “password”.");
  }
  for (const c of context) {
    const t = c.trim().toLowerCase();
    if (t.length >= 3 && lower.includes(t)) {
      bits -= 20;
      feedback.push("Don't include your name, username or email.");
      break;
    }
  }
  if (/(.)\1{3,}/.test(pw)) {
    bits -= 15;
    feedback.push("Avoid repeated characters.");
  }
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv)/i.test(pw)) {
    bits -= 15;
    feedback.push("Avoid sequences like “1234” or “qwer”.");
  }
  if (pw.length < 12) feedback.push("Use at least 12 characters.");
  if (pw.length < 16 && !feedback.length) feedback.push("Longer is stronger — try a passphrase of 4+ random words.");

  const score = (bits < 30 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4) as Strength["score"];
  const label = ["Very weak", "Weak", "Fair", "Strong", "Very strong"][score]!;
  return { score, label, feedback };
}
