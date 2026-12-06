import { checked, InfluencerError, type InfluencerContext } from "../serverContext";
import { attachments, conversation } from "../repositories/communicationServerRepository";
import { communicationHtml, communicationText, validateCommunication, validateResponse } from "../communicationValidation";
import { influencerEmailCapabilities } from "../emailCapabilities";

export function emailCapabilities(){return influencerEmailCapabilities({apiKey:process.env.RESEND_API_KEY,replyDomain:process.env.INFLUENCER_REPLY_DOMAIN,webhookSecret:process.env.INFLUENCER_WEBHOOK_SECRET});}
export function emailConfigured() { return emailCapabilities().emailConfigured; }
export async function saveCommunication(ctx:InfluencerContext,input:Record<string,unknown>) {
 if(!ctx.isSuper) throw new InfluencerError("Super admin access is required.",403);
 const values=validateCommunication(input);
 await attachments(ctx,values.attachment_ids);
 if(values.selected_ids.length) {
  const rows=checked(await ctx.db.from("influencer_profiles").select("id").eq("site_id",ctx.site.id).in("id",values.selected_ids));
  if(rows.length!==values.selected_ids.length) throw new InfluencerError("Recipients must belong to this market.");
 }
 const query=input.id?ctx.db.from("influencer_communications").update(values).eq("id",String(input.id)).eq("site_id",ctx.site.id).eq("state","draft"):
 ctx.db.from("influencer_communications").insert({...values,site_id:ctx.site.id,created_by:ctx.user.id});
 return checked(await query.select("*").single());
}
export async function replyToConversation(ctx:InfluencerContext,input:Record<string,unknown>) {
 const thread=await conversation(ctx,String(input.conversation_id||""));
 const direction=ctx.isSuper?(input.note?"note":"outbound"):"inbound";
 if(direction==="outbound"&&!emailConfigured()) throw new InfluencerError("Email sending is not configured.",503);
 const raw=String(input.body_html||"");
 if(raw.length>150000) throw new InfluencerError("Message is too large.");
 const response=ctx.isSuper?null:validateResponse(thread.kind,input);
 const ids=Array.isArray(input.attachment_ids)?[...new Set(input.attachment_ids.map(String))]:[];
 if(ids.length>5) throw new InfluencerError("Attach up to five files.");
 await attachments(ctx,ids,thread.id);
 const body=communicationHtml(raw);
 if(!communicationText(body)&&(!response||response.status==="replied")) throw new InfluencerError("Write a reply first.");
 const responseData=response?.status==="acknowledged"?{...response.data,policy_version:thread.details?.policy_version}:response?.data||{};
 const summary=response?`<p><strong>Response:</strong> ${response.status.replaceAll("_"," ")}</p>${Object.entries(responseData).map(([key,value])=>`<p>${communicationText(key)}: ${communicationText(value)}</p>`).join("")}`:"";
 const messageId=checked(await ctx.db.rpc("persist_influencer_reply",{target_thread:thread.id,target_site_id:ctx.site.id,actor_id:ctx.user.id,reply_direction:direction,reply_body:body+summary,reply_attachments:ids,next_response:response?.status||null,response_details:responseData}));
 return {id:messageId};
}

export async function processInfluencerOutbox(ctx:Pick<InfluencerContext,"db"|"site">,limit=8) {
 if(!emailConfigured()) throw new InfluencerError("Set RESEND_API_KEY to enable email sending.",503);
 let processed=0;
 for(let index=0;index<limit;index++) {
  const claimed=checked(await ctx.db.rpc("claim_influencer_email",{target_site_id:ctx.site.id}));
  const item=claimed?.[0]; if(!item) break;
  try {
   const message=checked(await ctx.db.from("influencer_messages").select("*").eq("id",item.message_id).single());
   const thread=checked(await ctx.db.from("influencer_conversations").select("*").eq("id",message.conversation_id).eq("site_id",ctx.site.id).single());
   if(!item.payload) {
    const profile=checked(await ctx.db.from("influencer_profiles").select("status,email_suppressed,receive_announcements,receive_collaborations").eq("id",thread.profile_id).eq("site_id",ctx.site.id).single());
    const allowed=profile.status==="approved"&&!profile.email_suppressed&&(["collaboration","rate_request"].includes(thread.kind)?profile.receive_collaborations:profile.receive_announcements);
    if(!allowed){checked(await ctx.db.from("influencer_email_outbox").update({state:"cancelled",error_message:"Recipient no longer eligible or opted out.",lease_until:null}).eq("id",item.id));processed++;continue;}
    const files=message.attachment_ids.length?checked(await ctx.db.from("influencer_communication_assets").select("*").in("id",message.attachment_ids).eq("site_id",ctx.site.id)):[];
    // Freeze 48-hour provider fetch URLs once; the retry window is under 24 hours.
    const emailAttachments=[];
    for(const file of files) {
     const link=checked(await ctx.db.storage.from("influencer-private").createSignedUrl(file.storage_path,172800,{download:file.filename}));
     emailAttachments.push({filename:file.filename,path:link.signedUrl});
    }
    const portal=`https://${ctx.site.primaryHostname}/my-influencer-communications?thread=${thread.id}`;
    const details=Object.entries(thread.details||{}).filter(([,value])=>Boolean(value)).map(([label,value])=>`<p><strong>${communicationText(label).replaceAll("_"," ")}:</strong> ${communicationText(value)}</p>`).join("");
    const deadline=thread.deadline?`<p>Response requested by ${communicationText(thread.deadline)}.</p>`:"";
    const priorInbound=checked(await ctx.db.from("influencer_messages").select("provider_id").eq("conversation_id",thread.id).eq("direction","inbound").not("provider_id","is",null).order("created_at",{ascending:false}).limit(1));
    let replyHeaders:Record<string,string>={};
    if(priorInbound[0]?.provider_id) {
     const prior=await fetch(`https://api.resend.com/emails/receiving/${priorInbound[0].provider_id}`,{headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`},signal:AbortSignal.timeout(10000)});
     if(prior.ok){const email=await prior.json();if(email.message_id)replyHeaders={"In-Reply-To":email.message_id,References:email.message_id};}
    }
    const replyTo=emailCapabilities().replyCaptureConfigured?`reply+${thread.reply_token}@${process.env.INFLUENCER_REPLY_DOMAIN}`:process.env.RESEND_REPLY_TO||ctx.site.settings?.contact_email||undefined;
    const payload={headers:replyHeaders,from:process.env.INFLUENCER_FROM_EMAIL||process.env.RESEND_FROM_EMAIL||"Seattle Desi TV <updates@seattledesitv.com>",to:[item.recipient_email],reply_to:replyTo,subject:item.subject,
     html:`<div style="max-width:640px;font-family:Arial,sans-serif;line-height:1.6">${communicationHtml(message.body_html).replace(/<img /g,'<img style="max-width:100%;height:auto;display:block" ')}${details}${deadline}<p><a href="${portal}">View conversation and respond</a></p><p><a href="https://${ctx.site.primaryHostname}/my-influencer-profile">Manage your contact preferences</a></p></div>`,
     text:`${communicationText(message.body_html)}\n\nView and respond: ${portal}`,attachments:emailAttachments};
    checked(await ctx.db.from("influencer_email_outbox").update({payload}).eq("id",item.id).is("payload",null));
    item.payload=checked(await ctx.db.from("influencer_email_outbox").select("payload").eq("id",item.id).single()).payload;
   }
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":`influencer-${item.id}`},body:JSON.stringify(item.payload),signal:AbortSignal.timeout(20000)});
   const result=await response.json();
   if(!response.ok) {
    if(response.status===429||response.status>=500) throw new Error(result.message||"Email provider temporarily unavailable.");
    checked(await ctx.db.from("influencer_email_outbox").update({state:"failed",error_message:String(result.message||"Email provider rejected the message."),lease_until:null}).eq("id",item.id));
   } else {
    checked(await ctx.db.from("influencer_email_outbox").update({state:"sent",provider_id:result.id,sent_at:new Date().toISOString(),lease_until:null,error_message:null}).eq("id",item.id));
   }
   processed++;
   if(index<limit-1) await new Promise(resolve=>setTimeout(resolve,650));
  } catch(error) {
   checked(await ctx.db.from("influencer_email_outbox").update({error_message:error instanceof Error?error.message:"Delivery interrupted."}).eq("id",item.id));
   break; // Lease expires; the same stable provider key is used on retry.
  }
 }
 return {processed};
}
