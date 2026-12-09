"use client";
import {useCallback,useEffect,useState} from "react";
import {useCurrentSite} from "../lib/sites/SiteContext";
import {InfluencerCommunicationService} from "../lib/influencers/services/influencerWorkspaceService";
import type {InfluencerDirectoryMode} from "../lib/influencers/directoryOrder";
export function useInfluencerDirectoryOrder(enabled:boolean){
 const site=useCurrentSite(),[mode,setMode]=useState<InfluencerDirectoryMode>("manual"),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const load=useCallback(async()=>{if(!enabled||!site.id)return;setLoading(true);setError("");try{const result=await InfluencerCommunicationService.request<{mode:InfluencerDirectoryMode}>("directory-settings");setMode(result.mode);}catch(cause){setError(cause instanceof Error?cause.message:"Could not load directory order.");}finally{setLoading(false);}},[enabled,site.id]);
 useEffect(()=>{const timer=setTimeout(()=>void load(),0);return()=>clearTimeout(timer);},[load]);
 async function save(value:InfluencerDirectoryMode){setSaving(true);setError("");setNotice("");try{const result=await InfluencerCommunicationService.request<{mode:InfluencerDirectoryMode}>("directory-settings",{mode:value});setMode(result.mode);setNotice("Public directory default order saved.");}catch(cause){setError(cause instanceof Error?cause.message:"Could not save directory order.");}finally{setSaving(false);}}
 return {mode,loading,saving,error,notice,save,load};
}
