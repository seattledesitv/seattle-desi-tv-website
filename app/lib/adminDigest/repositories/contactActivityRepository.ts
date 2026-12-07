import type {SupabaseClient} from "@supabase/supabase-js";
import {communicationText} from "../../influencers/communicationValidation";
import type {DigestContactActivity,DigestContactActivityItem} from "../types";
type Row=Record<string,unknown>;
export async function listContactDigestActivity(db:SupabaseClient,since:string,until:string,siteId:string):Promise<DigestContactActivity>{
 const result:DigestContactActivity={requests:[],replies:[],errors:[]};
 const item=(row:Row,id:string,requestId:string,message:string,createdAt:string):DigestContactActivityItem=>({id,requestId,name:String(row.name||"Unnamed contact"),email:String(row.email||""),phone:String(row.phone||""),interest:String(row.interest||"General inquiry"),message:message.slice(0,1000),status:String(row.status||"new"),createdAt});
 async function read(table:string,fields:string,inbound=false){
  const rows:Row[]=[];
  for(let offset=0;;offset+=1000){
   let query=db.from(table).select(fields).eq("site_id",siteId).gte("created_at",since).lt("created_at",until).order("created_at").order("id");
   if(inbound)query=query.eq("direction","inbound").eq("delivery_state","received");
   const {data,error}=await query.range(offset,offset+999);if(error)throw error;
   rows.push(...((data||[]) as unknown as Row[]));if(!data||data.length<1000)return rows;
  }
 }
 await Promise.all([
  (async()=>{try{const rows=await read("contact_requests","id,name,email,phone,interest,message,status,created_at");result.requests=rows.map(row=>item(row,String(row.id),String(row.id),String(row.message||""),String(row.created_at)));}catch{result.errors.push("New contact requests could not be loaded. Check Contact Requests in Studio.");}})(),
  (async()=>{try{
   const replies=await read("contact_request_messages","id,request_id,body_html,created_at",true);
   const ids=[...new Set(replies.map(row=>String(row.request_id)))],contacts=new Map<string,Row>();
   for(let offset=0;offset<ids.length;offset+=200){
    const {data,error}=await db.from("contact_requests").select("id,name,email,phone,interest,status").eq("site_id",siteId).in("id",ids.slice(offset,offset+200));if(error)throw error;
    for(const row of data||[])contacts.set(String(row.id),row);
   }
   result.replies=replies.flatMap(row=>{const contact=contacts.get(String(row.request_id));return contact?[item(contact,String(row.id),String(row.request_id),communicationText(row.body_html),String(row.created_at))]:[];});
  }catch{result.errors.push("New website replies could not be loaded. Check contact conversations in Studio.");}})(),
 ]);
 return result;
}
