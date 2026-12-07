import {createHash,randomBytes} from "node:crypto";
import {contactMessage,contactEmailPayload,conversationId} from "../conversationValidation";
import type { contactConversationRepository } from "../repositories/conversationServerRepository";
type Repository=ReturnType<typeof contactConversationRepository>;
export const hashReplyToken=(token:string)=>createHash("sha256").update(token).digest("hex");
export async function queueContactResponse(repository:Repository,context:{actorId:string;hostname:string;siteName:string},input:Record<string,unknown>){
 if(!process.env.RESEND_API_KEY)throw Error("Email sending is not configured.");
 const message=contactMessage(input),contact=await repository.request(message.request_id);
 const token=randomBytes(32).toString("hex");
 const payload=contactEmailPayload({hostname:context.hostname,siteName:context.siteName,recipient:contact.email||"",subject:message.subject,body_html:message.body_html,token,from:process.env.RESEND_FROM_EMAIL||"Seattle Desi TV <updates@seattledesitv.com>",replyTo:process.env.RESEND_REPLY_TO});
 await repository.enqueue({target_request:message.request_id,message_id:message.id,actor:context.actorId,message_subject:message.subject,message_body:message.body_html,email_payload:payload,link_hash:hashReplyToken(token)});
 return {id:message.id};
}
export async function processContactResponses(repository:Repository,targetId?:string,limit=3){
 if(!process.env.RESEND_API_KEY)return {processed:0};
 let processed=0;
 for(let index=0;index<limit;index++){
  const rows=await repository.claim(targetId),item=rows?.[0];if(!item)break;
  try{
   const contact=await repository.request(item.request_id);
   if(String(contact.email||"").trim().toLowerCase()!==item.recipient_email){await repository.fail(item.id,"Contact email changed. Refresh the request and compose a new message.",false);break;}
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"contact-request-"+item.id},body:JSON.stringify(item.payload),signal:AbortSignal.timeout(20000)});
   const result=await response.json();
   if(!response.ok){await repository.fail(item.id,String(result.message||"The email provider rejected this message."),response.status===429||response.status>=500);break;}
   if(!result.id)throw Error("The email provider did not confirm acceptance.");
   await repository.finish(item.id,String(result.id));processed++;
  }catch{
   // A timeout may follow provider acceptance. Keep the original payload and key for retry.
   await repository.fail(item.id,"Email acceptance could not be confirmed. Retry uses the same message to avoid duplicates.",true);break;
  }
  if(targetId)break;
  if(index+1<limit)await new Promise(resolve=>setTimeout(resolve,650));
 }
 return {processed};
}
export async function retryContactResponse(repository:Repository,id:unknown){const messageId=conversationId(id);const rows=await repository.retry(messageId);if(!rows.length)throw Error("This message cannot be retried now. It may already be sending/sent, or its 23-hour safe retry window has expired.");return processContactResponses(repository,messageId,1);}
