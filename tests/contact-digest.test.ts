import test from "node:test";
import assert from "node:assert/strict";
import type {SupabaseClient} from "@supabase/supabase-js";
import {listContactDigestActivity} from "../app/lib/adminDigest/repositories/contactActivityRepository";
import {contactActivityCount,contactActivityHtml} from "../app/lib/adminDigest/contactActivity";
type Row=Record<string,unknown>;
const from="2026-12-05T16:00:00Z",to="2026-12-06T16:00:00Z";
function database(tables:Record<string,Row[]>,failReplies=false){
 const scopes:{table:string;site:unknown}[]=[];
 return {scopes,db:{from(table:string){
  const filters:((row:Row)=>boolean)[]=[];
  const result=()=>({data:(tables[table]||[]).filter(row=>filters.every(filter=>filter(row))),error:failReplies&&table==="contact_request_messages"?{message:"missing migration"}:null});
  const query={select:(_fields:string)=>query,eq:(field:string,value:unknown)=>{filters.push(row=>row[field]===value);if(field==="site_id")scopes.push({table,site:value});return query;},gte:(field:string,value:string)=>{filters.push(row=>String(row[field])>=value);return query;},lt:(field:string,value:string)=>{filters.push(row=>String(row[field])<value);return query;},order:(_field:string)=>query,in:(field:string,values:string[])=>{filters.push(row=>values.includes(String(row[field])));return query;},range:async(start:number,end:number)=>{const r=result();return {...r,data:r.data.slice(start,end+1)};},then:(resolve:(value:ReturnType<typeof result>)=>unknown)=>Promise.resolve(result()).then(resolve)};
  return query;
 }} as unknown as SupabaseClient};
}
test("digest scopes contact requests and received replies to market and reporting window",async()=>{
 const current={id:"request",site_id:"seattle",name:"Applicant",email:"a@example.com",phone:"+14255550123",interest:"Volunteer",message:"I would like to join",status:"new",created_at:from};
 const fixture=database({contact_requests:[current,{...current,id:"other",site_id:"other"},{...current,id:"old",created_at:"2026-12-04T00:00:00Z"}],contact_request_messages:[
 {id:"reply",request_id:"request",site_id:"seattle",direction:"inbound",delivery_state:"received",body_html:"<p>Saturday works</p>",created_at:from},
 {id:"outbound",request_id:"request",site_id:"seattle",direction:"outbound",delivery_state:"sent",created_at:from},
 {id:"boundary",request_id:"request",site_id:"seattle",direction:"inbound",delivery_state:"received",created_at:to},
 {id:"foreign",request_id:"other",site_id:"other",direction:"inbound",delivery_state:"received",created_at:from},
 ]});
 const activity=await listContactDigestActivity(fixture.db,from,to,"seattle");
 assert.deepEqual(activity.requests.map(row=>row.id),["request"]);assert.deepEqual(activity.replies.map(row=>row.id),["reply"]);
 assert.equal(activity.replies[0].message,"Saturday works");assert.equal(activity.requests[0].phone,"+14255550123");assert.equal(contactActivityCount(activity),2);
 assert.ok(fixture.scopes.every(scope=>scope.site==="seattle"));
});
test("a missing reply table does not suppress new contacts or claim no activity",async()=>{
 const fixture=database({contact_requests:[{id:"request",site_id:"seattle",created_at:from,name:"Applicant"}]},true);
 const activity=await listContactDigestActivity(fixture.db,from,to,"seattle");assert.equal(activity.requests.length,1);assert.equal(activity.errors.length,1);assert.match(contactActivityHtml(activity,"https://example.com/studio"),/could not be loaded/);
});
test("email escapes user content, includes details, and links to the selected Studio conversation",()=>{
 const activity={requests:[{id:"one",requestId:"request",name:'<script>alert(1)</script>',email:"a@example.com",phone:"555",interest:"Volunteer",message:'<img src=x onerror="alert(1)">',status:"new",createdAt:from}],replies:[],errors:[]};
 const html=contactActivityHtml(activity,"https://example.com/studio");
 assert.match(html,/New contact requests \(1\)/);assert.match(html,/New contact replies \(0\)/);
 assert.match(html,/a@example.com/);assert.match(html,/555/);assert.match(html,/contact-requests\?request=request/);
 assert.doesNotMatch(html,/<script>|<img /);assert.match(html,/&lt;script&gt;/);
 assert.equal(contactActivityCount(undefined),0);
});
