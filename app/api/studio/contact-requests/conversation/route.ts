import {contactHandoffContext,contactHandoffFailure} from "../../../../lib/contactRequests/server";
import {contactConversationRepository} from "../../../../lib/contactRequests/repositories/conversationServerRepository";
import {conversationId} from "../../../../lib/contactRequests/conversationValidation";
import {queueContactResponse,processContactResponses,retryContactResponse} from "../../../../lib/contactRequests/services/conversationServerService";
export const maxDuration=60;
const json=(data:unknown)=>Response.json(data,{headers:{"Cache-Control":"no-store"}});
export async function GET(request:Request){
 try{
  const {db,context}=await contactHandoffContext(request);
  const repository=contactConversationRepository(db,context.siteId);
  const requestId=new URL(request.url).searchParams.get("request_id");
  if(!requestId)return json({summaries:await repository.summaries()});
  const id=conversationId(requestId),contact=await repository.request(id);
  return json({request:contact,messages:await repository.history(id),email_configured:Boolean(process.env.RESEND_API_KEY)});
 }catch(error){return contactHandoffFailure(error);}
}
export async function POST(request:Request){
 try{
  const {db,context}=await contactHandoffContext(request);
  const raw=await request.text();if(raw.length>180000)throw Error("Message is too large.");
  const input=JSON.parse(raw),repository=contactConversationRepository(db,context.siteId);
  if(input.action==="send"){
   const result=await queueContactResponse(repository,context,input);
   // Persist before delivery. If this request is interrupted, the same message is retried safely.
   await processContactResponses(repository,result.id,1);
   return json({id:result.id,messages:await repository.history(conversationId(input.request_id))});
  }
  if(input.action==="process"){await processContactResponses(repository,undefined,3);return json({ok:true});}
  if(input.action==="retry"){await retryContactResponse(repository,input.message_id);return json({ok:true});}
  if(input.action==="revoke"){await repository.request(conversationId(input.request_id));await repository.revoke(input.request_id);return json({ok:true});}
  throw Error("Choose a valid conversation action.");
 }catch(error){return contactHandoffFailure(error);}
}
