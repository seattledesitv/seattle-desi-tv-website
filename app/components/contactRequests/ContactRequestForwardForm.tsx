"use client";
import { useState } from "react";
import type { ContactRequest,HandoffPreview,OnboardingRecipient } from "../../lib/contactRequests/types";
import { MAX_HANDOFF_RECIPIENTS } from "../../lib/contactRequests/types";
type Props={
  requests:ContactRequest[];team:OnboardingRecipient[];loading:boolean;configured:boolean;busy:boolean;error:string;
  recipientIds:string[];subject:string;note:string;preview:HandoffPreview|null;
  onRecipients:(ids:string[])=>void;onSubject:(text:string)=>void;onNote:(text:string)=>void;
  onPreview:()=>void;onSend:()=>void;onBack:()=>void;onClose:()=>void;onReload:()=>void;
};
export default function ContactRequestForwardForm(props:Props) {
  const [search,setSearch]=useState("");
  const visible=props.team.filter(person=>(person.name+" "+person.email+" "+(person.title||"")).toLowerCase().includes(search.toLowerCase()));
  return <section aria-label="Send requests to onboarding team" className="rounded-2xl border border-pink-200 bg-white p-6 text-slate-950 shadow-xl">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-black">Send to onboarding team</h2><p className="mt-2 text-sm text-slate-600">Email the selected contact details and original messages to team members you choose.</p></div>
      <button type="button" disabled={props.busy} onClick={props.onClose} className="rounded-xl border px-4 py-2 font-bold disabled:opacity-50">Cancel</button></div>
    {props.error&&<p role="alert" className="my-4 rounded-xl bg-red-50 p-3 font-bold text-red-800">{props.error}</p>}
    {props.loading?<p role="status" className="my-5">Loading team members…</p>:props.preview?<>
      <div className="my-4 rounded-xl bg-pink-50 p-4"><p className="font-black">{props.preview.request_count} selected requests → {props.preview.recipients.length} team member(s)</p>
        <ul className="mt-2 list-inside list-disc">{props.preview.recipients.map(person=><li key={person.id}>{person.name} — {person.email}</li>)}</ul></div>
      <div aria-label="Onboarding email preview" className="my-5 max-h-[32rem] overflow-auto rounded-xl border p-4" dangerouslySetInnerHTML={{__html:props.preview.html}}/>
      <div className="flex flex-wrap gap-3"><button disabled={props.busy||!props.configured} type="button" onClick={props.onSend} className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white disabled:opacity-50">{props.busy?"Sending…":"Send onboarding email"}</button>
        <button type="button" disabled={props.busy} onClick={props.onBack} className="rounded-xl border px-5 py-3 font-bold">Back to editing</button></div>
    </>:<>
      <div className="my-4 rounded-xl bg-slate-50 p-4"><p className="font-bold">{props.requests.length} selected request(s)</p><ul className="mt-2 max-h-36 list-inside list-disc overflow-auto text-sm">{props.requests.map(request=><li key={request.id}>{request.name||"Unnamed contact"} · {request.interest||"General inquiry"}</li>)}</ul></div>
      <fieldset disabled={props.busy} className="my-5"><legend className="font-black">Choose onboarding team members</legend><p className="my-2 text-sm text-slate-600">{props.recipientIds.length} selected · up to {MAX_HANDOFF_RECIPIENTS} per email</p>
        <label className="block text-sm font-bold">Search team members<input value={search} onChange={event=>setSearch(event.target.value)} className="my-2 block w-full rounded-xl border p-3 font-normal" placeholder="Name, role or email"/></label>
        <div className="max-h-60 overflow-auto rounded-xl border">{visible.map(person=><label key={person.id} className="flex gap-3 border-b p-3"><input type="checkbox" aria-label={"Send to "+person.name+" ("+person.email+")"} checked={props.recipientIds.includes(person.id)} disabled={!props.recipientIds.includes(person.id)&&props.recipientIds.length>=MAX_HANDOFF_RECIPIENTS}
          onChange={event=>props.onRecipients(event.target.checked?[...props.recipientIds,person.id]:props.recipientIds.filter(id=>id!==person.id))}/>
          <span><strong>{person.name}</strong><span className="block break-all text-sm text-slate-500">{person.email}{person.title?" · "+person.title:""}</span></span></label>)}
          {!visible.length&&<p className="p-4 text-sm text-slate-500">{props.team.length?"No team members match this search.":"No team members with a valid email address were found."}</p>}</div>
      </fieldset>
      <label className="my-4 block font-bold">Subject (optional)<input disabled={props.busy} value={props.subject} maxLength={180} onChange={event=>props.onSubject(event.target.value)} placeholder="SDTV onboarding handoff" className="mt-2 w-full rounded-xl border p-3 font-normal"/></label>
      <label className="my-4 block font-bold">Handoff note (optional)<textarea disabled={props.busy} value={props.note} maxLength={5000} onChange={event=>props.onNote(event.target.value)} placeholder="Please reach out to these contacts and coordinate their onboarding." className="mt-2 min-h-28 w-full rounded-xl border p-3 font-normal"/></label>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={props.onPreview} disabled={props.busy||!props.recipientIds.length||!props.requests.length} className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white disabled:opacity-50">{props.busy?"Preparing…":"Review email"}</button><button type="button" disabled={props.busy} onClick={props.onReload} className="rounded-xl border px-4 py-3 font-bold">Refresh team list</button></div>
    </>}
    {!props.loading&&!props.configured&&<p className="mt-4 rounded-xl bg-amber-50 p-3 text-amber-900">Email sending is not configured. You can still prepare a preview.</p>}
  </section>;
}
