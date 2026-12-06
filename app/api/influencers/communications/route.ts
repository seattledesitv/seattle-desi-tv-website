import { influencerEmailLinks } from "../../../lib/influencers/communicationLinks";
import { influencerContext, apiError, checked, InfluencerError } from "../../../lib/influencers/serverContext";
import { conversation } from "../../../lib/influencers/repositories/communicationServerRepository";
import { saveCommunication, replyToConversation, processInfluencerOutbox, emailConfigured, emailCapabilities } from "../../../lib/influencers/services/communicationServerService";
import { listProfiles } from "../../../lib/influencers/repositories/profileServerRepository";
export const maxDuration=60;
export async function GET(request:Request) {
 try {
  const ctx=await influencerContext(request),url=new URL(request.url),id=url.searchParams.get("thread");
  if(id) {
   const thread=await conversation(ctx,id);
   let query=ctx.db.from("influencer_messages").select("id,conversation_id,direction,body_html,attachment_ids,created_at,source").eq("site_id",ctx.site.id).eq("conversation_id",id).order("created_at");
   if(!ctx.isSuper) query=query.neq("direction","note");
   const messages=checked(await query);
   if(!ctx.isSuper) checked(await ctx.db.from("influencer_conversations").update({read_at:new Date().toISOString()}).eq("id",id).eq("site_id",ctx.site.id));
   const {reply_token: _privateToken,...visible}=thread;
   void _privateToken;
   return Response.json({thread:visible,messages});
  }
  const profiles=await listProfiles(ctx);
  const owned=profiles.filter(p=>p.user_id===ctx.user.id||(!p.user_id&&p.email.toLowerCase()===ctx.user.email.toLowerCase()));
  let threads=ctx.db.from("influencer_conversations").select("id,communication_id,profile_id,recipient_name,subject,kind,response_status,response_data,acknowledged_at,read_at,last_message_at,deadline").eq("site_id",ctx.site.id).order("last_message_at",{ascending:false}).limit(1000);
  if(!ctx.isSuper) threads=threads.in("profile_id",owned.map(p=>p.id));
  const conversations=ctx.isSuper||owned.length?checked(await threads):[];
  const drafts=ctx.isSuper?checked(await ctx.db.from("influencer_communications").select("*").eq("site_id",ctx.site.id).eq("state","draft").order("created_at",{ascending:false})):[];
  const deliveries=ctx.isSuper?checked(await ctx.db.from("influencer_email_outbox").select("id,message_id,state,error_message,created_at,provider_id,influencer_messages(conversation_id)").eq("site_id",ctx.site.id).order("created_at",{ascending:false}).limit(2000)):[];
  return Response.json({isSuper:ctx.isSuper,profiles:ctx.isSuper?profiles:owned,conversations,drafts,deliveries,...emailCapabilities()});
 } catch(e) { return apiError(e); }
}
export async function POST(request:Request) {
 try {
  const input=await request.json(),ctx=await influencerContext(request,input.action==="reply"||input.action==="read"?"member":"super");
  if(input.action==="save") return Response.json({draft:await saveCommunication(ctx,input)});
  if(input.action==="reply") return Response.json({message:await replyToConversation(ctx,input)});
  if(input.action==="send") {
   if(!emailConfigured()) throw new InfluencerError("Email sending is not configured.",503);
   const count=checked(await ctx.db.rpc("queue_influencer_communication",{campaign_id:input.id,target_site_id:ctx.site.id}));
   return Response.json({queued:count});
  }
  if(input.action==="retry") {const id=checked(await ctx.db.rpc("retry_influencer_delivery",{delivery_id:input.id,target_site_id:ctx.site.id,actor_id:ctx.user.id}));return Response.json({id});}
  if(input.action==="process") return Response.json(await processInfluencerOutbox(ctx));
  if(input.action==="test") {
   if(!emailConfigured()) throw new InfluencerError("Email sending is not configured.",503);
   const {validateCommunication}=await import("../../../lib/influencers/communicationValidation");
   const values=validateCommunication(input);
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.INFLUENCER_FROM_EMAIL||process.env.RESEND_FROM_EMAIL||"Seattle Desi TV <updates@seattledesitv.com>",to:[ctx.user.email],subject:`TEST — ${values.subject}`,html:values.body_html+influencerEmailLinks(ctx.site.primaryHostname).html})});
   if(!response.ok) throw new InfluencerError("The test email could not be sent. Check the sender configuration.");
   return Response.json({sent:true});
  }
  throw new InfluencerError("Unknown communication action.");
 } catch(e) { return apiError(e); }
}
