// Promote a Google account (by email) to lecturer (approved) or admin, for testing.
// Usage: node --env-file=.env.local scripts/promote-user.mjs someone@gmail.com lecturer|admin|pro
import { createClient } from "@supabase/supabase-js";

const [email, target] = process.argv.slice(2);
if (!email || !["lecturer", "admin", "pro"].includes(target ?? "")) {
  console.error("Usage: node --env-file=.env.local scripts/promote-user.mjs <email> <lecturer|admin|pro>");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const patch =
  target === "admin"
    ? { role: "admin", onboarded: true }
    : target === "lecturer"
      ? { role: "lecturer", lecturer_status: "approved", onboarded: true }
      : { is_pro: true };

const { data, error } = await supabase.from("profiles").update(patch).ilike("email", email).select("id,email,role,lecturer_status,is_pro");
if (error) {
  console.error(error.message);
  process.exit(1);
}
if (!data?.length) {
  console.error(`No profile for ${email}. Sign in with Google once first.`);
  process.exit(1);
}
console.log("Updated:", data[0]);
