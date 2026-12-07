"use client";
import { useCallback,useEffect,useState } from "react";
import { useCurrentSite } from "../lib/sites/SiteContext";
import { ContactForwardClientService as service } from "../lib/contactRequests/services/contactForwardClientService";
import type { HandoffResult } from "../lib/contactRequests/services/contactForwardClientService";
import type { HandoffPreview, OnboardingRecipient } from "../lib/contactRequests/types";

export function useContactRequestForwarding(requestIds:string[],onSent:(result:HandoffResult)=>void) {
  const site=useCurrentSite();
  const [team,setTeam]=useState<OnboardingRecipient[]>([]),[loading,setLoading]=useState(true),[configured,setConfigured]=useState(false);
  const [recipientIds,setRecipientIds]=useState<string[]>([]),[subject,setSubject]=useState(""),[note,setNote]=useState("");
  const [preview,setPreview]=useState<HandoffPreview|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [batchId,setBatchId]=useState(()=>crypto.randomUUID());
  const loadTeam=useCallback(async()=>{
    setLoading(true);setError("");
    try {
      if(!site.id)throw Error("The active site could not be resolved.");
      const result=await service.team();setTeam(result.team);setConfigured(result.email_configured);setRecipientIds(current=>current.filter(id=>result.team.some(member=>member.id===id)));
    } catch(cause) {setError(cause instanceof Error?cause.message:"Could not load the team directory.");}
    finally {setLoading(false);}
  },[site.id]);
  useEffect(()=>{const timer=setTimeout(()=>void loadTeam(),0);return()=>clearTimeout(timer);},[loadTeam]);
  function edit(action:()=>void) {action();setPreview(null);setError("");setBatchId(crypto.randomUUID());}
  const input=()=>({request_ids:requestIds,recipient_ids:recipientIds,subject,note,batch_id:batchId});
  async function prepare() {
    setBusy(true);setError("");
    try {setPreview(await service.preview(input()));}
    catch(cause){setError(cause instanceof Error?cause.message:"Could not prepare the email.");}
    finally{setBusy(false);}
  }
  async function send() {
    if(!preview)return;
    setBusy(true);setError("");
    try {const result=await service.send(input(),preview);onSent(result);}
    catch(cause){setError(cause instanceof Error?cause.message:"The email could not be confirmed. Retry without changing this preview.");}
    finally{setBusy(false);}
  }
  return {team,loading,configured,recipientIds,subject,note,preview,busy,error,loadTeam,prepare,send,
    setRecipients:(ids:string[])=>edit(()=>setRecipientIds(ids)),
    setSubject:(value:string)=>edit(()=>setSubject(value)),
    setNote:(value:string)=>edit(()=>setNote(value)),
    back:()=>{setPreview(null);setError("");setBatchId(crypto.randomUUID());},
  };
}
