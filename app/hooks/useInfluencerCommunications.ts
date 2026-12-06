"use client";
import { useState,useEffect,useCallback } from "react";
import { InfluencerCommunicationService } from "../lib/influencers/services/influencerWorkspaceService";
const influencerApi=InfluencerCommunicationService.request;
import { InfluencerWorkspaceService } from "../lib/influencers/services/influencerWorkspaceService";
import { useCurrentSite } from "../lib/sites/SiteContext";
import type { CommunicationWorkspace,Conversation,Message,Draft } from "../lib/influencers/communicationTypes";
export function useInfluencerCommunications(){
 const site=useCurrentSite();
 const [data,setData]=useState<CommunicationWorkspace|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[thread,setThread]=useState<Conversation|null>(null),[messages,setMessages]=useState<Message[]>([]);
 const refresh=useCallback(async()=>{if(!site.id)throw Error("The active site could not be resolved.");const next=await influencerApi<CommunicationWorkspace>("communications");setData(next);return next;},[site.id]);
 const open=useCallback(async(id:string)=>{setError("");try{const result=await influencerApi<{thread:Conversation;messages:Message[]}>(`communications?thread=${encodeURIComponent(id)}`);setThread(result.thread);setMessages(result.messages);}catch(e){setError(e instanceof Error?e.message:"Could not load conversation.");}},[]);
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);void refresh().then(()=>{if(active){const id=new URLSearchParams(window.location.search).get("thread");if(id)void open(id);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});},0);return()=>{active=false;clearTimeout(timer);setThread(null);};},[refresh,open]);
 async function action<T>(input:unknown){setBusy(true);setError("");setNotice("");try{return await influencerApi<T>("communications",input);}catch(e){setError(e instanceof Error?e.message:"Communication failed.");throw e;}finally{setBusy(false);}}
 async function process(){setBusy(true);setError("");try{let total=0;for(let i=0;i<125;i++){const result=await influencerApi<{processed:number}>("communications",{action:"process"});total+=result.processed;if(!result.processed)break;await refresh();}await refresh();setNotice(`Delivery queue checked. ${total} message(s) processed.`);}catch(e){setError(e instanceof Error?e.message:"Delivery interrupted. Use Resume delivery to continue.");}finally{setBusy(false);}}
 async function save(draft:Draft){const result=await action<{draft:Draft}>({...draft,action:"save"});await refresh();setNotice("Draft saved.");return result.draft;}
 async function send(id:string){await action({action:"send",id});await refresh();await process();}
 async function reply(input:Record<string,unknown>){await action({...input,action:"reply"});await open(String(input.conversation_id));await refresh();setNotice("Response saved.");}
 async function upload(file:File,kind:"image"|"attachment",conversationId?:string){return InfluencerWorkspaceService.upload(file,kind,conversationId);}
 async function download(id:string){try{const result=await influencerApi<{url:string}>(`media?id=${id}`);window.open(result.url,"_blank","noopener,noreferrer");}catch(e){setError(e instanceof Error?e.message:"Attachment could not be opened.");}}
 return {data,loading,busy,error,notice,thread,messages,refresh,open,close:()=>setThread(null),save,send,reply,process,action,upload,download};
}