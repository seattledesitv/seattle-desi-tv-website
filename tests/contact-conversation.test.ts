import test from "node:test";
import assert from "node:assert/strict";
import {contactMessage,websiteReply,contactEmailPayload,replyToken} from "../app/lib/contactRequests/conversationValidation";
import {hashReplyToken,queueContactResponse,processContactResponses} from "../app/lib/contactRequests/services/conversationServerService";
const requestId="11111111-aaaa-aaaa-aaaa-111111111111",messageId="33333333-aaaa-aaaa-aaaa-333333333333",token="a".repeat(64);
test("validates headers, IDs and bodies while sanitizing rich text",()=>{
 const input={request_id:requestId,message_id:messageId,subject:"Hello",body_html:'<p><strong>Welcome</strong><script>alert(1)</script><a href="javascript:alert(1)">link</a></p>'};
 const value=contactMessage(input);
 assert.match(value.body_html,/<strong>Welcome/);assert.doesNotMatch(value.body_html,/script|javascript:/);
 assert.throws(()=>contactMessage({...input,subject:"Hello\r\nBcc:other@example.com"}));
 assert.throws(()=>contactMessage({...input,request_id:"bad"}));
 assert.throws(()=>contactMessage({...input,body_html:"<p></p>"}));
});
test("public replies are plain text, escaped and limited",()=>{
 assert.match(websiteReply({message_id:messageId,message:'Hello <img src=x onerror="alert(1)">'}).body_html,/&lt;img/);
 assert.throws(()=>websiteReply({message_id:messageId,message:"x".repeat(5001)}));
 assert.throws(()=>replyToken("short"));assert.equal(hashReplyToken(token).length,64);
});
test("email targets only canonical contact and always includes a private website reply link",()=>{
 const payload=contactEmailPayload({hostname:"www.seattledesitv.com",siteName:"Seattle Desi TV",recipient:" Applicant@Example.com ",subject:"Welcome",body_html:"<p>Welcome to the team</p>",token,from:"team@example.com"});
 assert.deepEqual(payload.to,["applicant@example.com"]);
 assert.match(payload.html,/Respond on the website/);assert.match(payload.text,/contact-conversation#key=/);
 assert.doesNotMatch(payload.html,/javascript:/);
 assert.throws(()=>contactEmailPayload({hostname:"example.com",siteName:"Test",recipient:"bad",subject:"Welcome",body_html:"Hello",token,from:"team@example.com"}));
});
test("queue uses canonical contact email and saves frozen email before delivery",async(t)=>{
 const oldKey=process.env.RESEND_API_KEY;process.env.RESEND_API_KEY="test-only";t.after(()=>{if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;});
 let saved:Record<string,unknown>={};
 const repository={request:async()=>({email:"canonical@example.com"}),enqueue:async(values:Record<string,unknown>)=>{saved=values;}};
 await queueContactResponse(repository as unknown as Parameters<typeof queueContactResponse>[0],{actorId:"actor",hostname:"example.com",siteName:"Test"},{request_id:requestId,message_id:messageId,subject:"Welcome",body_html:"<p>Hello there</p>",email:"forged@example.com"});
 assert.deepEqual((saved.email_payload as {to:string[]}).to,["canonical@example.com"]);
 assert.equal(saved.actor,"actor");assert.equal(String(saved.link_hash).length,64);
});
test("provider retries reuse exact payload and key; acceptance is persisted after send",async(t)=>{
 const oldKey=process.env.RESEND_API_KEY;process.env.RESEND_API_KEY="test-only";t.after(()=>{if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;});
 const item={id:messageId,request_id:requestId,recipient_email:"applicant@example.com",payload:{to:["applicant@example.com"],subject:"Welcome",html:"Frozen payload"}};
 const calls:{body:unknown;key:unknown}[]=[];let finished=false,failed=false;
 t.mock.method(globalThis,"fetch",async(_url:unknown,options:RequestInit)=>{calls.push({body:options.body,key:(options.headers as Record<string,string>)["Idempotency-Key"]});if(calls.length===1)throw Error("timeout");return new Response(JSON.stringify({id:"provider-id"}),{status:200});});
 const repository={claim:async()=>[item],request:async()=>({email:"applicant@example.com"}),fail:async()=>{failed=true;},finish:async()=>{finished=true;}};
 await processContactResponses(repository as unknown as Parameters<typeof processContactResponses>[0],messageId,1);
 assert.equal(failed,true);assert.equal(finished,false);
 await processContactResponses(repository as unknown as Parameters<typeof processContactResponses>[0],messageId,1);
 assert.equal(finished,true);assert.deepEqual(calls[0],calls[1]);
});
test("changed contact address blocks an already queued email",async(t)=>{
 const oldKey=process.env.RESEND_API_KEY;process.env.RESEND_API_KEY="test-only";t.after(()=>{if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;});
 let failure="";t.mock.method(globalThis,"fetch",()=>{throw Error("must not send");});
 const repository={claim:async()=>[{id:messageId,request_id:requestId,recipient_email:"old@example.com"}],request:async()=>({email:"changed@example.com"}),fail:async(_id:string,error:string,retry:boolean)=>{failure=error;assert.equal(retry,false);}};
 await processContactResponses(repository as unknown as Parameters<typeof processContactResponses>[0],messageId,1);assert.match(failure,/email changed/);
});
