import test from "node:test";
import assert from "node:assert/strict";
import { completedOnboardingIds } from "../app/lib/contactRequests/onboardingCompletion";
import { syncOnboardingCompletion } from "../app/lib/contactRequests/services/onboardingCompletionService";

test("matches normalized exact email for team-joining requests and explicit handoffs only",()=>{
 const requests=[
  {id:"volunteer",email:" Person@Example.com ",interest:"Volunteer",status:"new"},
  {id:"handoff",email:"person@example.com",interest:"General Inquiry",status:"shared_with_onboarding_team"},
  {id:"sponsor",email:"person@example.com",interest:"Sponsorship",status:"new"},
  {id:"closed",email:"person@example.com",interest:"Volunteer",status:"closed"},
  {id:"done",email:"person@example.com",interest:"Volunteer",status:"onboarding_completed"},
  {id:"different",email:"other@example.com",interest:"Volunteer",status:"new"},
  {id:"missing",email:"",interest:"Volunteer",status:"new"},
 ];
 assert.deepEqual(completedOnboardingIds(requests,[{email:"person@example.com",status:"approved",approved_role:"team_member"}]),["volunteer","handoff"]);
});
test("requires approved team access; submitted onboarding and non-team roles do not qualify",()=>{
 const rows=[{id:"request",email:"a@example.com",interest:"RJ / Radio Host",status:"reviewing"}];
 for(const approval of [{status:"pending",approved_role:"team_member"},{status:"rejected",approved_role:"team_member"},{status:"approved",approved_role:"volunteer"},{status:"approved",approved_role:"influencer"}]){
  assert.deepEqual(completedOnboardingIds(rows,[{email:"a@example.com",...approval}]),[]);
 }
});
test("a later nonapproved request prevents an older approval from completing onboarding",()=>{
 const rows=[{id:"request",email:"a@example.com",interest:"Internship",status:"responded"}];
 const approvals=[{email:"a@example.com",status:"approved",approved_role:"team_member",created_at:"2026-10-01"},{email:"a@example.com",status:"pending",requested_role:"team_member",created_at:"2026-11-01"}];
 assert.deepEqual(completedOnboardingIds(rows,approvals),[]);
 assert.deepEqual(completedOnboardingIds(rows,approvals.toReversed()),[]);
});
test("sync persists only matching IDs and skips approval reads when no requests remain",async()=>{
 let saved:string[]=[];
 const requests=[{id:"match",email:"a@example.com",interest:"Volunteer",status:"new"}];
 const repository={requests:async()=>requests,approvals:async()=>[{email:"a@example.com",status:"approved",approved_role:"team_member"}],complete:async(ids:string[])=>{saved=ids;return ids.length;}};
 assert.deepEqual(await syncOnboardingCompletion(repository),{updated_count:1});
 assert.deepEqual(saved,["match"]);
 assert.deepEqual(await syncOnboardingCompletion({...repository,requests:async()=>[],approvals:async()=>{throw Error("must not read");}}),{updated_count:0});
});
test("failed approval lookup does not write completion",async()=>{
 let wrote=false;
 await assert.rejects(syncOnboardingCompletion({requests:async()=>[{id:"a",email:"a@example.com",interest:"Volunteer",status:"new"}],approvals:async()=>{throw Error("unavailable");},complete:async()=>{wrote=true;return 0;}}),/unavailable/);
 assert.equal(wrote,false);
});
