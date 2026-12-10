// Seeds the clearly labelled DEMO project, a demo student, a demo lecturer and a demo Defense Room.
// Idempotent: safe to run again.
//   npm run seed:demo            (uses supabase/demo/analysis.json if present, else a built-in analysis)
//   npm run seed:demo -- --ai    (re-runs the real Project Analysis with Claude and saves it)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { buildProjectContext } from "@/lib/ai/context";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { AnalysisSchema, analysisSystem, analysisUserMessage, mockAnalysis, type Analysis } from "@/lib/ai/prompts/analysis";
import { sanitizeText, splitChapters } from "@/lib/docs/text";
import { DEFAULT_RUBRIC } from "@/lib/rubric";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (use --env-file=.env.local)");
const db = createClient(url, key, { auth: { persistSession: false } });

const TITLE = "DEMO: A Mobile App for Tracking Flood Alerts in Kumasi";
const ANALYSIS_FILE = "supabase/demo/analysis.json";

async function ensureUser(email: string, fullName: string) {
  const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
  const found = list?.users.find((u) => u.email === email);
  if (found) return found.id;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: fullName } });
  if (error) throw error;
  return data.user.id;
}

const { data: knust } = await db.from("institutions").select("id").ilike("name", "%Kwame Nkrumah%").maybeSingle();

// Demo accounts cannot sign in: they have no password and Google sign-in won't match these addresses.
const studentId = await ensureUser("demo-student@brainiac-viva.invalid", "Demo Student");
const lecturerId = await ensureUser("demo-lecturer@brainiac-viva.invalid", "Dr. Demo Lecturer");
await db.from("profiles").update({ role: "student", onboarded: true, institution_id: knust?.id ?? null, programme: "BSc Information Technology", level: "BSc" }).eq("id", studentId);
await db.from("profiles").update({ role: "lecturer", lecturer_status: "approved", onboarded: true, institution_id: knust?.id ?? null, department: "Information Systems" }).eq("id", lecturerId);

const raw = readFileSync("supabase/demo/flood-alerts.md", "utf8");
const text = sanitizeText(raw);
const chapters = splitChapters(text);

let { data: project } = await db.from("projects").select("id").eq("is_demo", true).limit(1).maybeSingle();
if (!project) {
  const { data, error } = await db
    .from("projects")
    .insert({ owner_id: studentId, title: TITLE, department: "BSc Information Technology", level: "BSc", is_demo: true, status: "draft", defense_date: null })
    .select("id")
    .single();
  if (error) throw error;
  project = data;
}
const projectId = project.id as string;

await db.from("documents").delete().eq("project_id", projectId);
const { error: docErr } = await db.from("documents").insert({
  project_id: projectId,
  kind: "chapters",
  file_name: "DEMO flood-alerts-thesis.docx",
  storage_path: `${projectId}/demo-not-in-storage.docx`,
  parsed_text: text,
  chapters,
  pages: 34,
  status: "parsed",
});
if (docErr) throw docErr;

let analysis: Analysis;
if (process.argv.includes("--ai")) {
  const context = buildProjectContext({ title: TITLE, department: "BSc Information Technology", level: "BSc", abstract: null, analysis: null }, [
    { kind: "chapters", file_name: "DEMO flood-alerts-thesis.docx", parsed_text: text, chapters },
  ]);
  const res = await callStructured({
    kind: "analysis",
    model: MODELS.deep,
    system: [textBlock(analysisSystem()), textBlock(context, true)],
    messages: [{ role: "user", content: analysisUserMessage }],
    schema: AnalysisSchema,
    maxTokens: 16000,
    effort: "medium",
    userId: null,
    mock: mockAnalysis,
  });
  analysis = res.data;
  writeFileSync(ANALYSIS_FILE, JSON.stringify(analysis, null, 2));
  console.log("analysis generated with Claude and saved to", ANALYSIS_FILE);
} else if (existsSync(ANALYSIS_FILE)) {
  analysis = AnalysisSchema.parse(JSON.parse(readFileSync(ANALYSIS_FILE, "utf8")));
} else {
  analysis = mockAnalysis();
}
await db.from("projects").update({ analysis, status: "ready", owner_id: studentId }).eq("id", projectId);

// Demo Defense Room
let { data: room } = await db.from("rooms").select("id").eq("join_code", "DEMO27").maybeSingle();
if (!room) {
  const { data, error } = await db
    .from("rooms")
    .insert({
      lecturer_id: lecturerId,
      name: "DEMO: BIT 400 – 2027 Defenses",
      join_code: "DEMO27",
      rubric: DEFAULT_RUBRIC,
      settings: { time_limit_minutes: 15, strictness: "standard", focus_areas: ["Methodology", "Technical/System"] },
    })
    .select("id")
    .single();
  if (error) throw error;
  room = data;
}
await db.from("room_questions").delete().eq("room_id", room.id);
await db.from("room_questions").insert([
  { room_id: room.id, area: "Methodology", question: "Why did you choose this research approach over the alternatives?" },
  { room_id: room.id, area: "Technical/System", question: "How did you test your system, and what failed?" },
  { room_id: room.id, area: "Relevance and Contribution", question: "Who will maintain this after you graduate?" },
]);
await db.from("room_members").upsert({ room_id: room.id, user_id: studentId, project_id: projectId, share_scores: true, share_transcripts: false });

console.log(`Demo ready: project ${projectId}, room ${room.id} (join code DEMO27)`);
