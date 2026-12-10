import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolvePanel, type AnswerMode, type PanelOverride, type SessionLength, type Strictness, type TranscriptTurn } from "@/lib/panel/config";
import type { PanelistId } from "@/lib/panel/panelists";

export interface SessionRow {
  id: string;
  project_id: string;
  user_id: string;
  room_id: string | null;
  strictness: Strictness;
  length: SessionLength;
  mode: AnswerMode;
  focus_areas: string[];
  status: "active" | "paused" | "completed" | "abandoned";
  present_first: boolean;
  team: boolean;
  started_at: string;
  ended_at: string | null;
}

export interface TurnRow {
  id: string;
  idx: number;
  speaker: PanelistId;
  reaction: string | null;
  question: string;
  target_area: string | null;
  follow_up: boolean;
  addressed_to: string | null;
  answer: string | null;
  answer_seconds: number | null;
  skipped: boolean;
  score: number | null;
  feedback: string | null;
  improved_answer: string | null;
}

export interface RoomSettings {
  time_limit_minutes?: number;
  strictness?: Strictness;
  focus_areas?: string[];
  panel?: PanelOverride[];
  external_examiner?: boolean;
}

export async function loadSession(supabase: SupabaseClient, sessionId: string) {
  const { data: session } = await supabase.from("defense_sessions").select("*").eq("id", sessionId).maybeSingle<SessionRow>();
  if (!session) return null;
  const { data: turns } = await supabase.from("turns").select("*").eq("session_id", sessionId).order("idx");
  return { session, turns: (turns ?? []) as TurnRow[] };
}

/** Room customisations (renamed panelists, external examiner, question bank) for a session in a room. */
export async function loadRoomForSession(supabase: SupabaseClient, roomId: string | null) {
  if (!roomId) return { settings: {} as RoomSettings, questions: [] as { area: string; question: string }[], name: null as string | null };
  const { data: room } = await supabase.from("rooms").select("name, settings").eq("id", roomId).maybeSingle();
  const { data: questions } = await supabase.from("room_questions").select("area, question").eq("room_id", roomId);
  return { settings: (room?.settings ?? {}) as RoomSettings, questions: questions ?? [], name: (room?.name as string) ?? null };
}

export function panelFor(settings: RoomSettings) {
  return resolvePanel(settings.panel, Boolean(settings.external_examiner));
}

export function toTranscript(turns: TurnRow[], names: Map<string, string> = new Map()): TranscriptTurn[] {
  return turns.map((t) => ({
    speaker: t.speaker,
    reaction: t.reaction ?? "",
    question: t.question,
    target_area: t.target_area ?? "General",
    follow_up: t.follow_up,
    answer: t.answer,
    answer_seconds: t.answer_seconds,
    skipped: t.skipped,
    addressed_to_name: t.addressed_to ? (names.get(t.addressed_to) ?? null) : null,
  }));
}

export interface TeamMember {
  user_id: string;
  full_name: string | null;
}

export async function loadTeam(supabase: SupabaseClient, projectId: string): Promise<TeamMember[]> {
  const { data } = await supabase.rpc("project_member_stats", { p_project: projectId });
  return ((data ?? []) as TeamMember[]).sort((a, b) => a.user_id.localeCompare(b.user_id));
}

export const firstNameOf = (full: string | null | undefined) => (full ?? "Student").split(" ")[0]!;
