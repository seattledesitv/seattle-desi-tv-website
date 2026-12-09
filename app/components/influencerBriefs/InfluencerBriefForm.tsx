"use client";
import {useState} from "react";
import type {InfluencerBriefInput,PublicCreator} from "../../lib/influencerBriefs/types";
type Props={values:InfluencerBriefInput;profiles:PublicCreator[];ready:boolean;saving:boolean;error:string;reference:string;onSet:(field:keyof InfluencerBriefInput,value:string|boolean)=>void;onToggle:(id:string)=>void;onSubmit:()=>void;verification:React.ReactNode};
export default function InfluencerBriefForm(props:Props){
 const [search,setSearch]=useState("");
 const selected=props.profiles.filter(row=>props.values.selected_ids.includes(row.id));
 const visible=props.profiles.filter(row=>(row.full_name+" "+row.niche+" "+row.city).toLowerCase().includes(search.toLowerCase()));
 const textField=(field:keyof InfluencerBriefInput,label:string,max:number,required=false,type="text")=><label className="block font-bold">{label}{required?" *":""}<input type={type} required={required} maxLength={max} value={String(props.values[field]||"")} onChange={event=>props.onSet(field,event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal"/></label>;
 return <form onSubmit={event=>{event.preventDefault();props.onSubmit();}} className="space-y-6 rounded-3xl bg-white p-6 text-slate-950 shadow-xl md:p-8">
 <div><h2 className="text-3xl font-black">Share your collaboration requirements</h2><p className="mt-3 text-slate-600">SDTV will review your brief and coordinate with suitable creators. Selecting influencers does not confirm availability or a booking. Your request is sent to SDTV for review first.</p></div>
 {props.error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{props.error}</p>}
 {props.reference&&<div role="status" className="rounded-xl bg-green-50 p-4 text-green-900"><p className="font-black">Your request was received. SDTV will contact you about next steps.</p><p className="mt-2 break-all text-sm">Reference: {props.reference}</p></div>}
 <fieldset disabled={props.saving} className="space-y-6">
 <section aria-label="Influencer preferences" className="rounded-2xl border border-pink-200 bg-pink-50 p-4"><h3 className="text-xl font-black">Your preferred influencers · {selected.length}/10</h3>
 {selected.length>0&&<ul className="my-3 flex flex-wrap gap-2">{selected.map(row=><li key={row.id} className="rounded-full bg-white px-3 py-2 text-sm font-bold">{row.full_name}<button type="button" onClick={()=>props.onToggle(row.id)} aria-label={"Remove "+row.full_name} className="ml-2 text-pink-700">×</button></li>)}</ul>}
 <label className="my-3 flex items-center gap-3 font-bold"><input type="checkbox" checked={props.values.helpChoose} onChange={event=>props.onSet("helpChoose",event.target.checked)}/>Help me choose suitable influencers</label>
 <label className="block text-sm font-bold">Find influencers<input value={search} onChange={event=>setSearch(event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" placeholder="Name, location or niche"/></label>
 <div className="mt-3 max-h-64 overflow-auto rounded-xl border bg-white">{!props.ready?<p className="p-4">Loading creators…</p>:visible.map(row=><label key={row.id} className="flex gap-3 border-b p-3"><input type="checkbox" aria-label={"Select "+row.full_name} checked={props.values.selected_ids.includes(row.id)} disabled={!row.collaboration_available||(!props.values.selected_ids.includes(row.id)&&selected.length>=10)} onChange={()=>props.onToggle(row.id)}/><span><strong>{row.full_name}</strong><span className="block text-sm text-slate-500">{row.city} · {row.niche}{!row.collaboration_available?" · Not accepting requests":""}</span></span></label>)}{props.ready&&!visible.length&&<p className="p-4 text-sm">No creators match this search. You can ask SDTV to recommend someone.</p>}</div>
 </section>
 <div className="grid gap-4 md:grid-cols-2">{textField("businessName","Business / organization name",200,true)}{textField("contactName","Your name",150,true)}{textField("email","Email",254,true,"email")}{textField("phone","Phone",50,false,"tel")}{textField("website","Website / social link",1000,false,"url")}{textField("location","Campaign location",300,true)}{textField("preferredDate","Preferred dates / timing",300,true)}{textField("budget","Budget range / guidance needed",300,true)}</div>
 <label className="block font-bold">Campaign goal *<textarea required minLength={10} maxLength={5000} value={props.values.goal} onChange={event=>props.onSet("goal",event.target.value)} className="mt-2 min-h-28 w-full rounded-xl border p-3 font-normal" placeholder="What do you want this collaboration to achieve?"/></label>
 <label className="block font-bold">Expected deliverables *<textarea required minLength={5} maxLength={3000} value={props.values.deliverables} onChange={event=>props.onSet("deliverables",event.target.value)} className="mt-2 min-h-24 w-full rounded-xl border p-3 font-normal" placeholder="For example: one reel, three stories, and an on-location visit."/></label>
 {textField("audience","Target audience",1000)}
 <label className="block font-bold">Additional notes for SDTV<textarea maxLength={5000} value={props.values.notes} onChange={event=>props.onSet("notes",event.target.value)} className="mt-2 min-h-24 w-full rounded-xl border p-3 font-normal"/></label>
 <label className="hidden" aria-hidden="true">Leave this blank<input tabIndex={-1} autoComplete="off" value={props.values.website_check||""} onChange={event=>props.onSet("website_check",event.target.value)}/></label>
 {props.verification}
 <button type="submit" disabled={props.saving||!props.ready||!props.values.captchaToken} className="rounded-xl bg-pink-600 px-6 py-4 font-black text-white disabled:opacity-50">{props.saving?"Submitting…":"Send requirements to SDTV"}</button>
 </fieldset>
 </form>;
}
