"use client";
import {communicationHtml} from "../../lib/influencers/communicationValidation";
import type {ContactMessage} from "../../lib/contactRequests/conversationTypes";
export default function ContactConversationHistory({messages,busy=false,onRetry}:{messages:ContactMessage[];busy?:boolean;onRetry?:(id:string)=>void}){
 return <section aria-label="Conversation history" className="space-y-4"><h3 className="text-xl font-black">Conversation history</h3>{!messages.length&&<p className="text-slate-500">No messages yet. Sending a response will start this conversation.</p>}
 {messages.map(message=><article key={message.id} className={"rounded-2xl border p-4 "+(message.direction==="inbound"?"border-blue-200 bg-blue-50":"bg-slate-50")}>
 <div className="flex flex-wrap justify-between gap-2 text-sm"><strong>{message.direction==="inbound"?"Contact → team":"Team → contact"}</strong><span>{new Date(message.created_at).toLocaleString()}</span></div>
 <p className="mt-2 font-bold">{message.subject}</p>{message.recipient_email&&<p className="text-sm text-slate-600">To: {message.recipient_email}</p>}
 {message.delivery_state&&<p className="my-2 text-sm font-bold">Status: {message.delivery_state==="sent"?"Sent · accepted by email provider":message.delivery_state}</p>}
 <div className="press-release-rich-text break-words [&_img]:max-w-full" dangerouslySetInnerHTML={{__html:communicationHtml(message.body_html)}}/>
 {message.error_message&&<p className="mt-3 text-sm text-red-800">{message.error_message}</p>}
 {onRetry&&message.delivery_state==="failed"&&<button type="button" disabled={busy} onClick={()=>onRetry(message.id)} className="mt-3 rounded-xl border px-4 py-2 font-bold disabled:opacity-50">Retry this email</button>}
 </article>)}</section>;
}
