"use client";
import { useState } from "react";
import StudioHeader from "../../components/StudioHeader";
import SafeImage from "../../components/SafeImage";
import InfluencerProfileEditor from "../../components/influencers/InfluencerProfileEditor";
import { useInfluencerProfiles } from "../../hooks/useInfluencerProfiles";
export default function StudioInfluencersPage(){
 const data=useInfluencerProfiles(),[editing,setEditing]=useState<string|null>(null),[search,setSearch]=useState("");
 const profiles=data.profiles.filter(p=>`${p.full_name} ${p.email} ${p.city} ${p.niche}`.toLowerCase().includes(search.toLowerCase()));
 return <main className="min-h-screen bg-slate-950 text-white"><StudioHeader/><div className="mx-auto max-w-7xl px-6 py-10"><h1 className="text-4xl font-black">Influencer Directory</h1><p className="mt-3 text-slate-300">Edit profiles and photos. Set directory order to control who appears first. Lower numbers appear first; names break ties.</p>
 {data.error&&<p role="alert" className="my-5 rounded-xl bg-red-100 p-4 text-red-900">{data.error}</p>}
 {data.loading?<p className="mt-5">Loading influencers…</p>:!data.isAdmin?<p className="mt-5">Administrator access is required.</p>:<>
 <div className="my-5 flex flex-wrap gap-3"><button className="rounded-xl bg-pink-600 px-4 py-3 font-black" onClick={()=>setEditing(editing==="new"?null:"new")}>Add influencer</button><a className="rounded-xl bg-white px-4 py-3 font-black text-slate-950" href="/studio/influencer-communications">Communications</a><a className="rounded-xl border border-white/30 px-4 py-3" href="/influencers">View public directory</a></div>
 {editing==="new"&&<InfluencerProfileEditor key="new" admin saving={data.saving} onSave={async values=>{await data.save(values);setEditing(null);}} onUpload={data.upload} onCancel={()=>setEditing(null)}/>}
 <label className="block">Search influencers<input value={search} onChange={e=>setSearch(e.target.value)} className="my-3 w-full rounded-xl border p-3 text-slate-950"/></label>
 <div className="grid gap-5">{profiles.map(p=><article key={p.id} className="rounded-3xl bg-white p-6 text-slate-950"><div className="flex flex-wrap items-center gap-4"><div className="h-20 w-20 overflow-hidden rounded-2xl bg-pink-50">{p.photo_url?<SafeImage src={p.photo_url} alt={p.full_name} className="h-full w-full object-cover"/>:<span className="grid h-full place-items-center text-3xl">{p.full_name.charAt(0)}</span>}</div><div className="min-w-0 flex-1"><h2 className="text-xl font-black">{p.full_name}</h2><p className="break-all text-sm text-slate-500">{p.email} · {p.city}</p><p className="text-sm">{p.status} · {p.public_listing?"Public":"Not public"} · Order {p.display_order??1000} · {p.user_id?"Claimed":"Unclaimed"}</p></div><button onClick={()=>setEditing(editing===p.id?null:p.id)} className="rounded-xl bg-slate-950 px-5 py-3 font-black text-white">Edit profile, photo & order</button></div>{editing===p.id&&<div className="mt-5"><InfluencerProfileEditor key={p.id} profile={p} admin saving={data.saving} onSave={data.save} onUpload={data.upload} onCancel={()=>setEditing(null)}/></div>}</article>)}{!profiles.length&&<p>No influencers match this search.</p>}</div></>}
 </div></main>;
}
