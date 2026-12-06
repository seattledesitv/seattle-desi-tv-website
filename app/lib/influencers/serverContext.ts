import "server-only";
import { createClient } from "@supabase/supabase-js";
import { resolveCurrentSite } from "../sites/siteResolver";

export class InfluencerError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function serverDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new InfluencerError("Influencer services are not configured.", 503);
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export function checked<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new InfluencerError(error.message);
  return data;
}
export async function influencerContext(request: Request, access: "member" | "admin" | "super" = "member") {
  const db = serverDatabase();
  const bearer = request.headers.get("authorization") || "";
  const token = bearer.startsWith("Bearer ") ? bearer.slice(7) : "";
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user?.email_confirmed_at) throw new InfluencerError("Sign in with a verified email address.", 401);
  const user = data.user;
  const admin = checked(await db.from("admins").select("role").eq("user_id", user.id).maybeSingle());
  const role = String(admin?.role || "").trim().toLowerCase();
  const isSuper = role === "super_admin", isAdmin = role.includes("admin");
  if ((access === "super" && !isSuper) || (access === "admin" && !isAdmin)) throw new InfluencerError(access === "super" ? "Super admin access is required." : "Admin access is required.", 403);
  const site = await resolveCurrentSite();
  if (!site.id) throw new InfluencerError("The active site could not be resolved.", 503);
  return { db, user, site, isSuper, isAdmin };
}
export type InfluencerContext = Awaited<ReturnType<typeof influencerContext>>;
export function ownsProfile(profile: { user_id: string | null; email: string }, user: { id: string; email?: string }) {
  return profile.user_id === user.id || (!profile.user_id && profile.email.toLowerCase() === user.email?.toLowerCase());
}
export function apiError(cause: unknown) {
  return Response.json({ error: cause instanceof Error ? cause.message : "The operation failed." }, { status: cause instanceof InfluencerError ? cause.status : 500 });
}
