import { checked, type InfluencerContext, InfluencerError, ownsProfile } from "../serverContext";
export async function conversation(ctx:InfluencerContext,id:string) {
  const row=checked(await ctx.db.from("influencer_conversations").select("*").eq("site_id",ctx.site.id).eq("id",id).single());
  if(!ctx.isSuper) {
    const profile=checked(await ctx.db.from("influencer_profiles").select("user_id,email").eq("id",row.profile_id).eq("site_id",ctx.site.id).single());
    if(!ownsProfile(profile,ctx.user)) throw new InfluencerError("Conversation access denied.",403);
  }
  return row;
}
export async function attachments(ctx:InfluencerContext,ids:string[],threadId?:string) {
  if(!ids.length) return [];
  const rows=checked(await ctx.db.from("influencer_communication_assets").select("*").eq("site_id",ctx.site.id).in("id",ids));
  if(rows.length!==ids.length||rows.some(row=>(!ctx.isSuper&&row.created_by!==ctx.user.id)||row.conversation_id!==(threadId||null))) throw new InfluencerError("One or more attachments do not belong to this message.",403);
  return rows;
}
export async function createMessage(ctx:InfluencerContext,row:Record<string,unknown>) { return checked(await ctx.db.from("influencer_messages").insert({...row,site_id:ctx.site.id,sender_user_id:ctx.user.id}).select("*").single()); }
