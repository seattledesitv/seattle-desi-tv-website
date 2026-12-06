"use client";
import { useCallback,useEffect,useState } from "react";
import { useCurrentSite } from "../lib/sites/SiteContext";
import { InfluencerWorkspaceService as service } from "../lib/influencers/services/influencerWorkspaceService";
import type { InfluencerProfile } from "../lib/influencers/types";
export function useInfluencerProfiles(own=false) {
 const site=useCurrentSite();
 const [profiles,setProfiles]=useState<InfluencerProfile[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[isAdmin,setIsAdmin]=useState(false),[isSuper,setIsSuper]=useState(false);
 const refresh=useCallback(async()=>{setLoading(true);setError("");try{if(!site.id)throw Error("The active site could not be resolved.");const result=await service.profiles(own);setProfiles(result.profiles);setIsAdmin(result.isAdmin);setIsSuper(result.isSuper);}catch(e){setError(e instanceof Error?e.message:"Profiles could not be loaded.");}finally{setLoading(false);}},[site.id,own]);
 useEffect(()=>{const timer=setTimeout(()=>void refresh(),0);return()=>clearTimeout(timer);},[refresh]);
 async function save(input:Record<string,unknown>){setSaving(true);setError("");try{await service.saveProfile(input);await refresh();}catch(e){setError(e instanceof Error?e.message:"Profile could not be saved.");throw e;}finally{setSaving(false);}}
 async function upload(file:File){return (await service.upload(file,"photo")).url;}
 return {profiles,loading,saving,error,isAdmin,isSuper,refresh,save,upload};
}
