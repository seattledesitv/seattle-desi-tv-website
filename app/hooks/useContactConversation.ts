"use client";
import {useCallback,useEffect,useState} from "react";
import {ContactConversationService as service} from "../lib/contactRequests/services/conversationClientService";
import {contactMessage} from "../lib/contactRequests/conversationValidation";
import type {ContactConversation} from "../lib/contactRequests/conversationTypes";
export function useContactConversation(requestId:string,onUpdated:()=>void){
 const [conversation,setConversation]=useState<ContactConversation|null>(null),[configured,setConfigured]=useState(false);
 const [subject,setSubject]=useState("Seattle Desi TV — following up on your request"),[body,setBody]=useState("");
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [messageId,setMessageId]=useState(()=>crypto.randomUUID()),[uncertain,setUncertain]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const result=await service.read(requestId);setConversation(result);setConfigured(result.email_configured);}catch(cause){setError(cause instanceof Error?cause.message:"Could not load this conversation.");}finally{setLoading(false);}},[requestId]);
 useEffect(()=>{const timer=setTimeout(()=>void load(),0);return()=>clearTimeout(timer);},[load]);
 async function send(){
  try{contactMessage({request_id:requestId,message_id:messageId,subject,body_html:body});}catch(cause){setError(cause instanceof Error?cause.message:"Write a valid message.");return;}
  setBusy(true);setError("");setNotice("");
  try{
   await service.send({request_id:requestId,message_id:messageId,subject,body_html:body});
   setBody("");setMessageId(crypto.randomUUID());setUncertain(false);
   setNotice("Message saved. Check its delivery status below; sent means accepted by the email provider.");
   await load();onUpdated();
  }catch(cause){setUncertain(true);setError((cause instanceof Error?cause.message:"Send could not be confirmed.")+" Refresh the conversation or retry this unchanged message.");}
  finally{setBusy(false);}
 }
 async function retry(id:string){setBusy(true);setError("");try{await service.retry(id);await load();onUpdated();}catch(cause){setError(cause instanceof Error?cause.message:"Could not retry this message.");}finally{setBusy(false);}}
 async function process(){setBusy(true);setError("");try{await service.process();await load();onUpdated();}catch(cause){setError(cause instanceof Error?cause.message:"Could not process queued emails.");}finally{setBusy(false);}}
 async function revoke(){setBusy(true);setError("");try{await service.revoke(requestId);setNotice("Existing website reply links were revoked. Sending a new message creates a fresh link.");}catch(cause){setError(cause instanceof Error?cause.message:"Could not revoke reply links.");}finally{setBusy(false);}}
 return {conversation,configured,subject,body,loading,busy,error,notice,uncertain,setSubject,setBody,load,send,retry,revoke,process};
}
