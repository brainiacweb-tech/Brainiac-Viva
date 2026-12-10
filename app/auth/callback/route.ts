import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-redirect";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const oauthError = searchParams.get("error");

  if (oauthError) {
    // e.g. access_denied when the user cancels on Google's consent screen
    const reason = oauthError === "access_denied" ? "cancelled" : "failed";
    return NextResponse.redirect(`${origin}/login?error=${reason}`);
  }
  if (!code) return NextResponse.redirect(`${origin}/login?error=failed`);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(`${origin}/login?error=failed`);

  // Profile row is created by the DB trigger; refresh Google name/photo each sign-in.
  const meta = data.user.user_metadata as Record<string, string | undefined>;
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded")
    .eq("id", data.user.id)
    .maybeSingle();

  await supabase
    .from("profiles")
    .update({
      avatar_url_google: meta.avatar_url ?? meta.picture ?? null,
      email: data.user.email ?? null,
    })
    .eq("id", data.user.id);

  const dest = profile?.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(`${origin}${dest}`);
}
