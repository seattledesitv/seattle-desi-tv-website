import test from "node:test";
import assert from "node:assert/strict";
import {validateInfluencerBrief,selectedCreators,shortlistIds,invitationFromBrief,briefContactMessage} from "../app/lib/influencerBriefs/validation";
import {emptyInfluencerBrief} from "../app/lib/influencerBriefs/types";
import {submitInfluencerBrief,prepareInfluencerInvitation} from "../app/lib/influencerBriefs/services/briefServerService";
const requestId="55555555-aaaa-aaaa-aaaa-555555555555",creatorId="11111111-1111-1111-1111-111111111111";
const input={...emptyInfluencerBrief(),request_id:requestId,businessName:"Local Business",contactName:"Requester",email:" Client@Example.com ",phone:"5551234567",website:"https://example.com",goal:"Launch a local restaurant",preferredDate:"Next month",budget:"$500–$1000",location:"Seattle",deliverables:"One reel and three stories",notes:"Private coordinator notes",selected_ids:[creatorId],helpChoose:false};
test("requires a valid bounded brief and a shortlist or recommendation request",()=>{
 const value=validateInfluencerBrief(input);assert.equal(value.email,"client@example.com");
 assert.throws(()=>validateInfluencerBrief({...input,selected_ids:[],helpChoose:false}));
 assert.doesNotThrow(()=>validateInfluencerBrief({...input,selected_ids:[],helpChoose:true}));
 assert.throws(()=>validateInfluencerBrief({...input,goal:"x".repeat(5001)}));
 assert.throws(()=>validateInfluencerBrief({...input,email:"client@example.com\r\nBcc:other@example.com"}));
 assert.deepEqual(shortlistIds([creatorId,creatorId]),[creatorId]);assert.throws(()=>shortlistIds(Array.from({length:11},(_,i)=>"11111111-1111-1111-1111-"+String(i).padStart(12,"0"))));
});
test("canonical selection rejects unavailable and unknown creators",()=>{
 const profiles=[{id:creatorId,full_name:"Canonical Creator",collaboration_available:true}];
 assert.equal(selectedCreators([creatorId],profiles)[0].full_name,"Canonical Creator");
 assert.throws(()=>selectedCreators([requestId],profiles));assert.throws(()=>selectedCreators([creatorId],[{...profiles[0],collaboration_available:false}]));
});
test("invitation excludes requester private details, other creators and internal notes",()=>{
 const draft=invitationFromBrief(validateInfluencerBrief({...input,businessName:"<script>bad</script> Business"}));
 assert.doesNotMatch(draft.body_html,/<script>|Client@|client@|5551234567|Private coordinator notes/);
 assert.match(draft.body_html,/&lt;script&gt;/);assert.match(draft.body_html,/not a confirmed booking/);
 assert.match(briefContactMessage(validateInfluencerBrief(input),["Canonical Creator"]),/Canonical Creator/);
});
test("submission stores canonical names and creates no influencer communication",async()=>{
 let saved:Record<string,unknown>={};
 const repository={publicCreators:async()=>[{id:creatorId,full_name:"Canonical Creator",collaboration_available:true}],save:async(values:Record<string,unknown>)=>{saved=values;}};
 await submitInfluencerBrief(repository as unknown as Parameters<typeof submitInfluencerBrief>[0],{...input,preferredInfluencer:"Forged Name"});
 assert.deepEqual(saved.profile_snapshot,[{id:creatorId,full_name:"Canonical Creator"}]);assert.match(String(saved.contact_message),/Canonical Creator/);assert.doesNotMatch(String(saved.contact_message),/Forged Name/);
});
test("invitation preparation uses selected eligible IDs and only prepares a draft",async()=>{
 let saved:Record<string,unknown>={};
 const repository={get:async()=>({brief:validateInfluencerBrief(input)}),profiles:async()=>[{id:creatorId}],prepare:async(values:Record<string,unknown>)=>{saved=values;return "draft-id";}};
 assert.deepEqual(await prepareInfluencerInvitation(repository as unknown as Parameters<typeof prepareInfluencerInvitation>[0],requestId,"super",[creatorId]),{id:"draft-id"});
 assert.deepEqual(saved.recipients,[creatorId]);assert.equal(saved.actor,"super");
 await assert.rejects(prepareInfluencerInvitation(repository as unknown as Parameters<typeof prepareInfluencerInvitation>[0],requestId,"super",[requestId]),/no longer eligible/);
});
