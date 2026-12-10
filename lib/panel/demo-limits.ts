import "server-only";

/** The guest demo is always a Quick defense. */
export const DEMO_TURNS = 5;
/** Demo defenses a single IP may start per day (per server instance; a soft guard against abuse). */
const DEMO_STARTS_PER_IP = 3;

const starts = new Map<string, { day: string; n: number }>();

export function demoStartAllowed(ip: string) {
  const day = new Date().toISOString().slice(0, 10);
  const s = starts.get(ip);
  if (!s || s.day !== day) {
    starts.set(ip, { day, n: 1 });
    return true;
  }
  if (s.n >= DEMO_STARTS_PER_IP) return false;
  s.n += 1;
  return true;
}
