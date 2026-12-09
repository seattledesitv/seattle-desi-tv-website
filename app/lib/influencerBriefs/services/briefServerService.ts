import {validateInfluencerBrief,selectedCreators,briefContactMessage,invitationFromBrief,shortlistIds} from "../validation";
import type {influencerBriefRepository} from "../repositories/briefServerRepository";
type Repository=ReturnType<typeof influencerBriefRepository>;
export async function submitInfluencerBrief(repository:Repository,input:Record<string,unknown>){
 const brief=validateInfluencerBrief(input);
 const selected=selectedCreators(brief.selected_ids,await repository.publicCreators());
 await repository.save({target_request:brief.request_id,brief_data:brief,profile_snapshot:selected.map(row=>({id:row.id,full_name:row.full_name})),contact_message:briefContactMessage(brief,selected.map(row=>row.full_name))});
 return {id:brief.request_id,brief};
}
export async function prepareInfluencerInvitation(repository:Repository,requestId:string,actor:string,ids:unknown){
 const brief=await repository.get(requestId);if(!brief)throw Error("This collaboration request could not be found.");
 const recipients=shortlistIds(ids);if(!recipients.length)throw Error("Choose at least one influencer for the invitation.");
 const eligible=await repository.profiles();if(recipients.some(id=>!eligible.some(row=>row.id===id)))throw Error("One or more selected influencers are no longer eligible.");
 const draft=invitationFromBrief(brief.brief);
 const id=await repository.prepare({target_request:requestId,actor,recipients,draft_subject:draft.subject,draft_body:draft.body_html,draft_details:draft.details});
 return {id};
}
