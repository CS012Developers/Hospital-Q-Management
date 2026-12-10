import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const input = await request.json() as { language?: "en" | "kn"; theme?: "light" | "dark" };
  const updates: { language?: "en" | "kn"; theme?: "light" | "dark" } = {};
  if (input.language === "en" || input.language === "kn") updates.language = input.language;
  if (input.theme === "light" || input.theme === "dark") updates.theme = input.theme;
  const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
