import { influencerApi } from "../repositories/influencerApiRepository";
import { profileChanges } from "../profileValidation";
import type { InfluencerProfile } from "../types";
export const InfluencerWorkspaceService={
 profiles:(own=false)=>influencerApi<{profiles:InfluencerProfile[];isSuper:boolean;isAdmin:boolean}>(own?"profiles?own=1":"profiles"),
 saveProfile:async(input:Record<string,unknown>)=>{profileChanges(input);return influencerApi<{profile:InfluencerProfile}>("profiles",input);},
 upload:async(file:File,kind:"photo"|"image"|"attachment",conversationId?:string)=>{
  if(file.size>3*1024*1024) throw Error(`Choose a file up to 3 MB.`);
  const form=new FormData();form.set("file",file);form.set("kind",kind);if(conversationId)form.set("conversation_id",conversationId);
  return influencerApi<{url?:string;asset?:{id:string;filename:string}}>("media",form);
 },
};

export const InfluencerCommunicationService={request:influencerApi};
