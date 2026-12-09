"use client";
import {useEffect,useMemo,useState} from "react";
import {useCurrentSite} from "../lib/sites/SiteContext";
import type {PublicCreator} from "../lib/influencerBriefs/types";
import {MAX_CREATOR_SHORTLIST,shortlistIds} from "../lib/influencerBriefs/validation";
export function useInfluencerShortlist(profiles:PublicCreator[],ready:boolean){
 const site=useCurrentSite(),storageKey="sdtv-creator-shortlist:"+site.id;
 const [ids,setIds]=useState<string[]>([]),[initializedKey,setInitializedKey]=useState(""),[error,setError]=useState("");
 const allowedIds=useMemo(()=>profiles.filter(row=>row.collaboration_available).map(row=>row.id),[profiles]);
 useEffect(()=>{
  if(!ready||!site.id)return;
  const timer=setTimeout(()=>{
   let cached:string[]=[];
   try{cached=shortlistIds(JSON.parse(sessionStorage.getItem(storageKey)||"[]"));}catch{/* Start with an empty shortlist if storage is unavailable. */}
   const params=new URLSearchParams(window.location.search),requested=params.get("creators")||params.get("influencerId");
   if(requested){try{cached=shortlistIds(requested.split(","));}catch{setError("Some selections could not be restored. Please choose creators again.");}}
   setIds(cached.filter(id=>allowedIds.includes(id)));setInitializedKey(storageKey);
  },0);return()=>clearTimeout(timer);
 },[ready,site.id,storageKey,allowedIds]);
 useEffect(()=>{if(initializedKey!==storageKey)return;try{sessionStorage.setItem(storageKey,JSON.stringify(ids));}catch{/* The shortlist still works for this page. */}},[ids,initializedKey,storageKey]);
 function toggle(id:string){setError("");if(ids.includes(id)){setIds(ids.filter(value=>value!==id));return;}if(ids.length>=MAX_CREATOR_SHORTLIST){setError("You can choose up to 10 influencers.");return;}if(allowedIds.includes(id))setIds([...ids,id]);}
 function clear(){setIds([]);setError("");}
 return {ids,selected:profiles.filter(row=>ids.includes(row.id)),toggle,clear,error,href:"/influencer-coverage-request"+(ids.length?"?creators="+ids.join(","):"")};
}
