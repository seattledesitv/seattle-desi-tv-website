import type { SupabaseClient } from "@supabase/supabase-js";
export function conversationChecked<T>({data,error}:{data:T;error:{message:string}|null}):T{
 if(error)throw Error(error.message.includes("does not exist")||error.message.includes("schema cache")?"Contact messaging setup is not complete. Run the contact-request conversations migration.":error.message);
 return data;
}
export function contactConversationRepository(db:SupabaseClient,siteId:string){
 return {
  request:async(id:string)=>conversationChecked(await db.from("contact_requests").select("id,name,email,interest,message,status").eq("site_id",siteId).eq("id",id).single()),
  summaries:async()=>conversationChecked(await db.from("contact_request_conversations").select("request_id,awaiting_team,updated_at").eq("site_id",siteId).order("updated_at",{ascending:false}).limit(1000)),
  history:async(id:string)=>{const rows=[];for(let offset=0;;offset+=1000){const page=conversationChecked(await db.from("contact_request_messages").select("id,direction,subject,body_html,created_at,delivery_state,error_message,recipient_email,sent_at,first_attempt_at").eq("site_id",siteId).eq("request_id",id).order("created_at").order("id").range(offset,offset+999));rows.push(...page);if(page.length<1000)return rows;}},
  enqueue:async(values:Record<string,unknown>)=>conversationChecked(await db.rpc("enqueue_contact_reply",{target_site:siteId,...values})),
  claim:async(id?:string)=>conversationChecked(await db.rpc("claim_contact_reply",{target_site:siteId,target_message:id||null})),
  finish:async(id:string,provider:string)=>conversationChecked(await db.rpc("finish_contact_reply",{target_site:siteId,target_message:id,email_id:provider})),
  fail:async(id:string,error:string,retry:boolean)=>conversationChecked(await db.from("contact_request_messages").update({delivery_state:retry?"queued":"failed",error_message:error.slice(0,500),lease_until:null,next_attempt_at:new Date(Date.now()+60000).toISOString()}).eq("site_id",siteId).eq("id",id).eq("delivery_state","sending")),
  retry:async(id:string)=>conversationChecked(await db.from("contact_request_messages").update({delivery_state:"queued",next_attempt_at:new Date().toISOString(),error_message:null}).eq("site_id",siteId).eq("id",id).eq("direction","outbound").eq("delivery_state","failed").or("first_attempt_at.is.null,first_attempt_at.gt."+new Date(Date.now()-23*60*60*1000).toISOString()).select("id")),
  revoke:async(id:string)=>conversationChecked(await db.from("contact_request_reply_links").delete().eq("site_id",siteId).eq("request_id",id)),
  publicRead:async(hash:string)=>conversationChecked(await db.rpc("read_contact_conversation",{target_site:siteId,link_hash:hash})),
  publicReply:async(hash:string,id:string,body:string)=>conversationChecked(await db.rpc("reply_contact_conversation",{target_site:siteId,link_hash:hash,message_id:id,message_body:body})),
 };
}
