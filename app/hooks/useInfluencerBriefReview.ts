"use client";
import {useCallback,useEffect,useState} from "react";
import {InfluencerBriefService as service,type BriefReview} from "../lib/influencerBriefs/services/briefClientService";
export function useInfluencerBriefReview(requestId:string){
 const [data,setData]=useState<BriefReview|null>(null),[ids,setIds]=useState<string[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const result=await service.review(requestId);setData(result);setIds(result.brief?.selected_profiles.map(row=>row.id).filter(id=>result.profiles.some(profile=>profile.id===id))||[]);}catch(cause){setError(cause instanceof Error?cause.message:"Could not load collaboration details.");}finally{setLoading(false);}},[requestId]);
 useEffect(()=>{const timer=setTimeout(()=>void load(),0);return()=>clearTimeout(timer);},[load]);
 async function prepare(){setBusy(true);setError("");try{await service.prepare(requestId,ids);await load();}catch(cause){setError(cause instanceof Error?cause.message:"Could not prepare the invitation.");}finally{setBusy(false);}}
 return {data,ids,setIds,loading,busy,error,load,prepare};
}
