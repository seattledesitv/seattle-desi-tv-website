"use client";
import {useCallback,useEffect,useState} from "react";
import {ContactConversationService as service} from "../lib/contactRequests/services/conversationClientService";
import type {ContactConversation} from "../lib/contactRequests/conversationTypes";
export function usePublicContactConversation(){
 const [token,setToken]=useState(""),[conversation,setConversation]=useState<ContactConversation|null>(null),[message,setMessage]=useState("");
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [messageId,setMessageId]=useState(()=>crypto.randomUUID()),[uncertain,setUncertain]=useState(false);
 const load=useCallback(async(key:string)=>{setLoading(true);setError("");try{if(!key)throw Error("Open the private reply link in the email from the team.");setConversation(await service.publicRead(key));}catch(cause){setError(cause instanceof Error?cause.message:"This conversation is unavailable.");}finally{setLoading(false);}},[]);
 useEffect(()=>{const timer=setTimeout(()=>{const key=new URLSearchParams(window.location.hash.slice(1)).get("key")||"";setToken(key);void load(key);},0);return()=>clearTimeout(timer);},[load]);
 async function send(){setBusy(true);setError("");setNotice("");try{setConversation(await service.publicReply(token,{message_id:messageId,message}));setMessage("");setMessageId(crypto.randomUUID());setUncertain(false);setNotice("Your reply was saved. The team can see it in this conversation.");}catch(cause){setUncertain(true);setError((cause instanceof Error?cause.message:"Your reply could not be confirmed.")+" Retry the same reply to avoid duplicates.");}finally{setBusy(false);}}
 return {conversation,message,loading,busy,error,notice,uncertain,setMessage,send,refresh:()=>load(token)};
}
