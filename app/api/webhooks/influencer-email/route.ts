import { randomUUID } from "node:crypto";
import { serverDatabase, checked } from "../../../lib/influencers/serverContext";
import { verifyInfluencerWebhook,deliveryState } from "../../../lib/influencers/webhookValidation";
import { communicationHtml } from "../../../lib/influencers/communicationValidation";
export const maxDuration=60;
async function provider(path:string) {
 const response=await fetch(`https://api.resend.com${path}`,{headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error("Could not retrieve inbound email.");return response.json();
}
function address(value:string){return (value.match(/<([^>]+)>/)?.[1]||value).trim().toLowerCase();}
export async function POST(request:Request) {
 let event;
 try {event=verifyInfluencerWebhook(await request.text(),request.headers,process.env.INFLUENCER_WEBHOOK_SECRET||"");}catch{return Response.json({error:"Invalid signature."},{status:400});}
 try {
  const db=serverDatabase(),eventId=request.headers.get("svix-id");
  if(checked(await db.from("influencer_email_events").select("id").eq("id",eventId).maybeSingle()))return Response.json({ok:true});
  const providerId=String(event.data?.email_id||"");
  if(!/^[0-9a-f-]{36}$/i.test(providerId))return Response.json({ok:true});
  if(event.type==="email.received") {
   const recipients:Array<string>=event.data.to||[];
   const replyDomain=String(process.env.INFLUENCER_REPLY_DOMAIN||"").toLowerCase();
   const token=recipients.map(address).filter(to=>to.endsWith(`@${replyDomain}`)).map(to=>to.match(/^reply\+([0-9a-f-]{36})@/i)?.[1]).find(Boolean);
   if(!token)return Response.json({ok:true});
   const thread=checked(await db.from("influencer_conversations").select("*").eq("reply_token",token).maybeSingle());
   if(!thread||address(String(event.data.from||""))!==thread.recipient_email.toLowerCase())return Response.json({ok:true});
   const email=await provider(`/emails/receiving/${providerId}`);
   if(address(String(email.from||""))!==thread.recipient_email.toLowerCase())return Response.json({ok:true});
   const ids:string[]=[];let total=0;let omitted=false;
   const list=await provider(`/emails/receiving/${providerId}/attachments`);
   omitted=(list.data||[]).length>5;
   for(const file of (list.data||[]).slice(0,5)) {
    if(!["application/pdf","text/plain","image/jpeg","image/png","image/webp","image/gif"].includes(file.content_type)||Number(file.size)>10*1024*1024||total+Number(file.size)>15*1024*1024){omitted=true;continue;}
    const existing=checked(await db.from("influencer_communication_assets").select("id").eq("storage_path",`${thread.site_id}/inbound/${providerId}/${file.id}`).maybeSingle());
    if(existing){ids.push(existing.id);continue;}
    // Provider-signed URLs only, never a URL supplied in the email body.
    const url=new URL(file.download_url);if(url.protocol!=="https:")throw Error("Invalid attachment URL.");
    const download=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:"error"});
    if(!download.ok)throw Error("Attachment download failed.");
    const bytes=Buffer.from(await download.arrayBuffer());total+=bytes.length;
    if(bytes.length>10*1024*1024||total>15*1024*1024){omitted=true;continue;}
    const id=randomUUID(),path=`${thread.site_id}/inbound/${providerId}/${file.id}`;
    checked(await db.storage.from("influencer-private").upload(path,bytes,{contentType:file.content_type,upsert:true}));
    checked(await db.from("influencer_communication_assets").upsert({id,site_id:thread.site_id,conversation_id:thread.id,storage_path:path,filename:String(file.filename||"attachment").slice(0,180),content_type:file.content_type},{onConflict:"storage_path"}));ids.push(id);
   }
   const escaped=String(email.text||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>");
   const html=communicationHtml(String(email.html||`<p>${escaped}</p>`).slice(0,150000));
   const body=html+(omitted?"<p>Some attachments were omitted because of file type or size. Please share them through your SDTV conversation.</p>":"");
   const inserted=await db.from("influencer_messages").insert({site_id:thread.site_id,conversation_id:thread.id,direction:"inbound",source:"email",body_html:body,provider_id:providerId,attachment_ids:ids});
   if(inserted.error&&inserted.error.code!=="23505")throw Error(inserted.error.message);
   checked(await db.from("influencer_conversations").update({last_message_at:new Date().toISOString()}).eq("id",thread.id));
   checked(await db.from("influencer_conversations").update({response_status:"replied"}).eq("id",thread.id).eq("response_status","awaiting_reply"));
  } else if(["email.delivered","email.bounced","email.complained","email.failed"].includes(event.type)) {
   const item=checked(await db.from("influencer_email_outbox").select("id,state,site_id,recipient_email").eq("provider_id",providerId).maybeSingle());
   if(!item) {
    // Other SDTV email modules share this provider. A race with our sender will be retried by Resend.
    const sent=await provider(`/emails/${providerId}`);
    if(String(sent.reply_to||"").includes("reply+"))throw Error("Outbox delivery is not recorded yet; retry.");
    return Response.json({ok:true});
   }
   checked(await db.from("influencer_email_outbox").update({state:deliveryState(item.state,event.type),...(event.type==="email.delivered"?{delivered_at:event.created_at}:{}),...(event.type==="email.bounced"||event.type==="email.failed"?{error_message:event.data?.bounce?.message||"Email delivery failed."}:{})}).eq("id",item.id));
   if(event.type==="email.bounced"||event.type==="email.complained") checked(await db.from("influencer_profiles").update({email_suppressed:true}).eq("site_id",item.site_id).ilike("email",item.recipient_email));
  } else return Response.json({ok:true});
  const recorded=await db.from("influencer_email_events").insert({id:eventId,event_type:event.type,provider_id:providerId,occurred_at:event.created_at});
  if(recorded.error&&recorded.error.code!=="23505")throw Error(recorded.error.message);
  return Response.json({ok:true});
 } catch {return Response.json({error:"Email event processing failed; retry required."},{status:500});}
}
