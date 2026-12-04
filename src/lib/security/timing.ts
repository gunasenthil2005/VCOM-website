/**
 * Minimum-duration padding for credential checks.
 *
 * Argon2 verification already dominates the cost of both real and dummy paths.
 * Padding every failure response up to a floor (plus small random jitter)
 * smooths remaining variance from database lookups. The wait is a timer — it
 * does not block the event loop — and the floor is small enough not to become
 * a denial-of-service amplifier.
 */
export const AUTH_RESPONSE_FLOOR_MS = 450;
export const AUTH_RESPONSE_JITTER_MS = 60;

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function padToFloor(startedAt: number, floorMs = AUTH_RESPONSE_FLOOR_MS, jitterMs = AUTH_RESPONSE_JITTER_MS) {
  const target = floorMs + Math.floor(Math.random() * jitterMs);
  const elapsed = performance.now() - startedAt;
  if (elapsed < target) await sleep(target - elapsed);
}
