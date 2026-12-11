import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

/** The guest demo is always a Quick defense. */
export const DEMO_TURNS = 5;
/**
 * Demo defenses and verdicts one network may use per day. Set high enough that a room of judges or a class on one
 * office or campus network can all try it; the global caps below still bound the total cost.
 */
const DEMO_STARTS_PER_IP = 25;
const DEMO_VERDICTS_PER_IP = 25;
/** All networks together, per day: bounds what the public demo can cost even under abuse. */
const DEMO_STARTS_GLOBAL = 400;
const DEMO_VERDICTS_GLOBAL = 300;

/** Network addresses are stored only as a salted hash, so the table never holds a raw IP. */
function hashIp(ip: string) {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-16) ?? "brainiac-viva";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

async function consume(ip: string, kind: "start" | "verdict", perIp: number, global: number) {
  const { data, error } = await createAdminClient().rpc("demo_consume", { p_ip_hash: hashIp(ip), p_kind: kind, p_limit: perIp, p_global: global });
  if (error) {
    console.error("[demo-limits]", error.code, error.message);
    return true; // a counting failure should not take the demo down; the per-instance burst limiter still applies
  }
  return data === true;
}

/** Counts a demo start for this network. False when today's limit (per network or overall) is used up. */
export function demoStartAllowed(ip: string) {
  return consume(ip, "start", DEMO_STARTS_PER_IP, DEMO_STARTS_GLOBAL);
}

/** Counts a demo verdict for this network. False when today's limit (per network or overall) is used up. */
export function demoVerdictAllowed(ip: string) {
  return consume(ip, "verdict", DEMO_VERDICTS_PER_IP, DEMO_VERDICTS_GLOBAL);
}
