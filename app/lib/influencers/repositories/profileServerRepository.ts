import type { InfluencerContext } from "../serverContext";
import { checked } from "../serverContext";
export async function listProfiles(ctx: InfluencerContext) {
  const query = () => ctx.db.from("influencer_profiles").select("*").eq("site_id",ctx.site.id).order("display_order").order("full_name").order("id");
  if (ctx.isAdmin) return checked(await query());
  const [linked,unclaimed] = await Promise.all([query().eq("user_id",ctx.user.id),query().is("user_id",null).ilike("email",ctx.user.email.replace(/[\\%_]/g,"\\$&"))]);
  const rows=[...checked(linked),...checked(unclaimed)];
  return rows.filter(row => row.user_id === ctx.user.id || (!row.user_id && String(row.email).toLowerCase() === ctx.user.email.toLowerCase()));
}
export async function findProfile(ctx: InfluencerContext, id: string) { return checked(await ctx.db.from("influencer_profiles").select("*").eq("site_id",ctx.site.id).eq("id",id).single()); }
export async function saveProfile(ctx: InfluencerContext, id: string | null, changes: Record<string, unknown>) {
  const query = id ? ctx.db.from("influencer_profiles").update({...changes,updated_at:new Date().toISOString()}).eq("id",id).eq("site_id",ctx.site.id) : ctx.db.from("influencer_profiles").insert({...changes,site_id:ctx.site.id});
  return checked(await query.select("*").single());
}
