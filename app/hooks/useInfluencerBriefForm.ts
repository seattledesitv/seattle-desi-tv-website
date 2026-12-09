"use client";
import {useCallback,useEffect,useState} from "react";
import {useCurrentSite} from "../lib/sites/SiteContext";
import {InfluencerBriefService as service} from "../lib/influencerBriefs/services/briefClientService";
import {emptyInfluencerBrief,type InfluencerBriefInput,type PublicCreator} from "../lib/influencerBriefs/types";
import {useInfluencerShortlist} from "./useInfluencerShortlist";
export function useInfluencerBriefForm(){
 const site=useCurrentSite(),[profiles,setProfiles]=useState<PublicCreator[]>([]),[ready,setReady]=useState(false),[saving,setSaving]=useState(false);
 const [form,setForm]=useState(emptyInfluencerBrief),[recommend,setRecommend]=useState<boolean|null>(null),[token,setToken]=useState(""),[captchaKey,setCaptchaKey]=useState(0),[error,setError]=useState(""),[reference,setReference]=useState("");
 const shortlist=useInfluencerShortlist(profiles,ready);
 const load=useCallback(async()=>{setError("");setReady(false);try{const result=await service.profiles();setProfiles(result.profiles);setReady(true);}catch(cause){setError(cause instanceof Error?cause.message:"Could not load creators.");}},[]);
 useEffect(()=>{const timer=setTimeout(()=>{setForm(current=>({...current,request_id:crypto.randomUUID()}));void load();},0);return()=>clearTimeout(timer);},[load,site.id]);
 const values={...form,selected_ids:shortlist.ids,helpChoose:recommend??!shortlist.ids.length,captchaToken:token};
 function set(field:keyof InfluencerBriefInput,value:string|boolean){setError("");if(field==="helpChoose")setRecommend(Boolean(value));else setForm(current=>({...current,[field]:value}));}
 async function submit(){setError("");setSaving(true);try{const result=await service.submit(values);setReference(result.reference);shortlist.clear();setForm({...emptyInfluencerBrief(),request_id:crypto.randomUUID()});setRecommend(null);}catch(cause){setError(cause instanceof Error?cause.message:"Could not submit your request. Please retry.");}finally{setSaving(false);setToken("");setCaptchaKey(current=>current+1);}}
 return {profiles,ready,saving,values,set,token,setToken,captchaKey,error,reference,shortlist,submit,load};
}
