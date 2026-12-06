import {influencerEmailCapabilities} from "../app/lib/influencers/emailCapabilities";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac } from "node:crypto";
import {communicationHtml,validateCommunication,validateResponse} from "../app/lib/influencers/communicationValidation";
import {profileChanges} from "../app/lib/influencers/profileValidation";
import {verifyInfluencerWebhook,deliveryState} from "../app/lib/influencers/webhookValidation";
test("email HTML allows rich text and HTTPS images while stripping executable content",()=>{
 const html=communicationHtml('<h2>Collab</h2><p><strong>Hi</strong><a href="javascript:alert(1)">bad</a></p><img src="https://example.com/photo.jpg" onerror="alert(1)"><img src="data:image/svg+xml,test"><script>alert(1)</script><iframe src="https://bad.com"></iframe>');
 assert.match(html,/<strong>Hi<\/strong>/);assert.match(html,/https:\/\/example.com\/photo.jpg/);
 assert.doesNotMatch(html,/javascript:|onerror|<script|<iframe|data:image/);
});
const valid={subject:"Collaboration opportunity",body_html:"<p>Hello creators</p>",kind:"collaboration",selected_ids:["11111111-1111-1111-1111-111111111111"],details:{team:"SDTV"}};
test("campaign validation freezes unique valid recipient IDs and requires policy versions",()=>{
 assert.equal(validateCommunication({...valid,selected_ids:[...valid.selected_ids,...valid.selected_ids]}).selected_ids.length,1);
 assert.throws(()=>validateCommunication({...valid,subject:"Subject\r\nBcc: wrong@example.com"}));
 assert.throws(()=>validateCommunication({...valid,kind:"policy"}));
 assert.throws(()=>validateCommunication({...valid,selected_ids:["bad"]}));
 assert.equal(validateCommunication({...valid,kind:"policy",details:{policy_version:"v2"}}).details.policy_version,"v2");
});
test("response actions are scoped to message purpose and rates have explicit deliverables",()=>{
 assert.deepEqual(validateResponse("collaboration",{response_status:"interested"}),{status:"interested",data:{}});
 assert.throws(()=>validateResponse("announcement",{response_status:"acknowledged"}));
 assert.throws(()=>validateResponse("rate_request",{response_status:"rate_submitted",amount:"10.999",currency:"USD",deliverables:"One reel"}));
 assert.throws(()=>validateResponse("rate_request",{response_status:"rate_submitted",amount:100,currency:"USD"}));
 assert.equal(validateResponse("rate_request",{response_status:"rate_submitted",amount:"250.50",currency:"usd",deliverables:"One reel"}).data.amount,250.5);
});
test("profile editing accepts safe fields and never copies approval, ownership or order",()=>{
 const value=profileChanges({full_name:"Creator",photo_url:"example.com/photo.jpg",status:"approved",user_id:"other",display_order:0,approved_by:"attacker"});
 assert.deepEqual(value,{full_name:"Creator",photo_url:"https://example.com/photo.jpg"});
 assert.throws(()=>profileChanges({full_name:""}));
 assert.throws(()=>profileChanges({receive_announcements:"true"}));
 assert.throws(()=>profileChanges({photo_url:"javascript:alert(1)"}));
});
test("webhooks require the original payload, a valid signature and a recent timestamp",()=>{
 const secret="whsec_"+Buffer.from("test-secret-with-enough-entropy").toString("base64"),now=Date.now(),stamp=String(Math.floor(now/1000)),id="msg_test",payload='{"type":"email.delivered"}';
 const signature=createHmac("sha256",Buffer.from(secret.slice(6),"base64")).update(id+"."+stamp+"."+payload).digest("base64");
 const headers=new Headers({"svix-id":id,"svix-timestamp":stamp,"svix-signature":"v1,"+signature});
 assert.equal(verifyInfluencerWebhook(payload,headers,secret,now).type,"email.delivered");
 assert.throws(()=>verifyInfluencerWebhook(payload+" ",headers,secret,now));
 assert.throws(()=>verifyInfluencerWebhook(payload,headers,secret,now+301000));
 assert.throws(()=>verifyInfluencerWebhook(payload,new Headers(),secret,now));
});
test("late delivery events cannot downgrade complaints or bounces",()=>{
 assert.equal(deliveryState("complained","email.delivered"),"complained");
 assert.equal(deliveryState("bounced","email.delivered"),"bounced");
 assert.equal(deliveryState("delivered","email.failed"),"delivered");
 assert.equal(deliveryState("sent","email.delivered"),"delivered");
});

test("existing outgoing email settings enable sending without requiring inbound setup",()=>{
 assert.deepEqual(influencerEmailCapabilities({apiKey:"existing-key"}),{emailConfigured:true,replyCaptureConfigured:false});
 assert.deepEqual(influencerEmailCapabilities({apiKey:"existing-key",replyDomain:"reply.example.com",webhookSecret:"configured"}),{emailConfigured:true,replyCaptureConfigured:true});
 assert.deepEqual(influencerEmailCapabilities({}),{emailConfigured:false,replyCaptureConfigured:false});
});

import {influencerReturnPath,influencerLoginLink,influencerEmailLinks} from "../app/lib/influencers/communicationLinks";
test("every email includes a direct website response button and profile update link",()=>{
 const id="11111111-1111-1111-1111-111111111111",links=influencerEmailLinks("www.seattledesitv.com",id);
 assert.equal(links.response,"https://www.seattledesitv.com/my-influencer-communications?thread="+id);
 assert.match(links.html,/Respond on the website/);assert.match(links.html,/Update my profile/);
 assert.equal(influencerReturnPath(new URL(influencerLoginLink("/my-influencer-communications?thread="+id),"https://example.com").search),"/my-influencer-communications?thread="+id);
});
test("sign-in return paths reject external redirects and preserve existing default login behavior",()=>{
 for(const next of ["https://evil.example","//evil.example","/studio","/my-influencer-communications-evil","/my-influencer-communications"+String.fromCharCode(92)+"evil"])assert.equal(influencerReturnPath("?next="+encodeURIComponent(next)),null);
 assert.equal(influencerReturnPath(""),null);assert.equal(influencerReturnPath("?next=%2Fmy-influencer-profile"),"/my-influencer-profile");
 assert.equal(influencerReturnPath("?next="+encodeURIComponent("/my-influencer-communications?thread=bad")),"/my-influencer-communications");
});