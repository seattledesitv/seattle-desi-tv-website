import assert from "node:assert/strict";
import { test } from "node:test";
import { validateHandoff, resolveHandoffSelection, buildHandoffEmail } from "../app/lib/contactRequests/forwarding";
import { prepareContactHandoff, sendContactHandoff, type HandoffDependencies } from "../app/lib/contactRequests/services/contactForwardService";
const requestId="11111111-1111-1111-1111-111111111111",otherId="22222222-2222-2222-2222-222222222222",memberId="33333333-3333-3333-3333-333333333333",batch="44444444-4444-4444-4444-444444444444";
const input={request_ids:[requestId],recipient_ids:[memberId],subject:"",note:"Please coordinate onboarding.",batch_id:batch};
const requests=[{id:requestId,name:"Applicant",email:"applicant@example.com",phone:"+14255550123",interest:"Volunteer",message:"I would like to join the team.",source:"website_contact",status:"new",created_at:"2026-12-06T18:00:00Z"}];
const team=[{id:memberId,name:"Team Member",email:"TEAM@example.com",title:"Onboarding"}];
const context={siteId:"site-seattle",siteName:"Seattle Desi TV",siteShortName:"SDTV",hostname:"www.seattledesitv.com",timezone:"America/Los_Angeles",actorId:"actor",actorEmail:"coordinator@example.com"};
function dependencies() {
 const calls:{site:string;ids?:string[]}[]=[], deliveries:{payload:Parameters<HandoffDependencies["deliver"]>[0];key:string}[]=[];
 const api:HandoffDependencies={
  loadRequests:async(site,ids)=>{calls.push({site,ids});return requests.filter(row=>ids.includes(row.id));},
  loadTeam:async(site)=>{calls.push({site});return team;},
  deliver:async(payload,key)=>{deliveries.push({payload,key});return "provider-id";},
 };
 return {api,calls,deliveries};
}
test("selection validates IDs, limits and email header fields",()=>{
 assert.equal(validateHandoff({...input,request_ids:[requestId,requestId]}).request_ids.length,1);
 for(const value of [{...input,request_ids:[]},{...input,recipient_ids:[]},{...input,request_ids:["bad"]},{...input,subject:"Hi\r\nBcc: other@example.com"},{...input,note:"x".repeat(5001)}])assert.throws(()=>validateHandoff(value));
 assert.throws(()=>validateHandoff({...input,request_ids:Array.from({length:51},(_,i)=>i.toString(16).padStart(8,"0")+"-1111-1111-1111-111111111111")}));
});
test("unknown requests and non-team recipients fail the entire handoff",()=>{
 assert.throws(()=>resolveHandoffSelection({...input,request_ids:[requestId,otherId]},requests,team));
 assert.throws(()=>resolveHandoffSelection({...input,recipient_ids:[otherId]},requests,team));
 assert.throws(()=>resolveHandoffSelection(input,requests,[{...team[0],email:"invalid"}]));
 const duplicate={...team[0],id:otherId,email:"team@example.com"};
 assert.equal(resolveHandoffSelection({...input,recipient_ids:[memberId,otherId]},requests,[...team,duplicate]).recipients.length,1);
});
test("forwarded email includes complete contact details and safely renders untrusted applicant text",()=>{
 const email=buildHandoffEmail({...context,siteName:context.siteName,siteShortName:context.siteShortName,senderEmail:context.actorEmail,subject:"",note:'<img src=x onerror="bad()">',requests:[{...requests[0],name:"<script>bad()</script>",message:"Line one\n<b>original text</b>"}]});
 assert.match(email.text,/applicant@example.com/);assert.match(email.text,/\+14255550123/);assert.match(email.text,/Volunteer/);assert.match(email.text,/Line one\n<b>original text<\/b>/);
 assert.doesNotMatch(email.html,/<script>|<img src=x|<b>original text/);
 assert.match(email.html,/&lt;script&gt;/);assert.match(email.html,/Open Contact Requests in Studio/);
 assert.match(email.text,/coordinator@example.com/);
});
test("preview and send load records from the current market and use only canonical team email addresses",async()=>{
 const deps=dependencies();
 const preview=await prepareContactHandoff(context,{...input,recipients:["outside@example.com"],requests:[{message:"forged"}]},deps.api);
 await sendContactHandoff(context,{...input,fingerprint:preview.fingerprint,prepared_at:preview.prepared_at},deps.api);
 assert.ok(deps.calls.every(call=>call.site===context.siteId));
 assert.deepEqual(deps.deliveries[0].payload.to,["team@example.com"]);
 assert.equal(deps.deliveries[0].payload.replyTo,context.actorEmail);
 assert.doesNotMatch(deps.deliveries[0].payload.text,/forged/);
 assert.match(deps.deliveries[0].payload.text,/I would like to join/);
 assert.ok(!deps.deliveries[0].payload.to.includes("applicant@example.com"));
});
test("a changed request or an expired preview prevents sending",async()=>{
 const deps=dependencies(),preview=await prepareContactHandoff(context,input,deps.api);
 const modified={...deps.api,loadRequests:async()=>[{...requests[0],message:"Updated applicant message"}]};
 await assert.rejects(sendContactHandoff(context,{...input,fingerprint:preview.fingerprint,prepared_at:preview.prepared_at},modified),/changed/);
 await assert.rejects(sendContactHandoff(context,{...input,fingerprint:preview.fingerprint,prepared_at:"2020-01-01"},deps.api),/expired/);
 assert.equal(deps.deliveries.length,0);
});
test("retries use the same provider idempotency key and stable payload",async()=>{
 const deps=dependencies(),preview=await prepareContactHandoff(context,input,deps.api),command={...input,fingerprint:preview.fingerprint,prepared_at:preview.prepared_at};
 await sendContactHandoff(context,command,deps.api);
 await sendContactHandoff(context,command,deps.api);
 assert.equal(deps.deliveries[0].key,deps.deliveries[1].key);
 assert.deepEqual(deps.deliveries[0].payload,deps.deliveries[1].payload);
});
