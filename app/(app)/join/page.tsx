import { redirect } from "next/navigation";

/** Shareable join link (/join?code=ABC123): lands on the Project page with the code filled in. */
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const clean = (code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  redirect(clean ? `/project?code=${clean}#rooms` : "/project#rooms");
}
