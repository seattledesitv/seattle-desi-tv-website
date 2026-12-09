import {influencerBriefPublicApi,influencerBriefAdminApi} from "../repositories/briefClientRepository";
import {validateInfluencerBrief} from "../validation";
import type {InfluencerBriefInput,PublicCreator,StoredInfluencerBrief} from "../types";
import type {InfluencerProfile} from "../../influencers/types";
export type BriefReview={brief:StoredInfluencerBrief|null;canInvite:boolean;profiles:InfluencerProfile[];communication:{id:string;state:string;subject:string;selected_ids:string[]}|null;responses:{id:string;recipient_name:string;response_status:string;response_data:Record<string,string|number>}[]};
export const InfluencerBriefService={
 profiles:()=>influencerBriefPublicApi<{profiles:PublicCreator[]}>(),
 submit:(input:InfluencerBriefInput)=>{validateInfluencerBrief(input);return influencerBriefPublicApi<{success:boolean;reference:string}>(input);},
 review:(id:string)=>influencerBriefAdminApi<BriefReview>(id),
 prepare:(id:string,ids:string[])=>influencerBriefAdminApi<{id:string}>(id,{selected_ids:ids}),
};
