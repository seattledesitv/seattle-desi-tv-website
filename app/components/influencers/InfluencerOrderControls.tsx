"use client";
import {useState} from "react";
export default function InfluencerOrderControls({id,pinned,order,saving,onSave}:{id:string;pinned:boolean;order:number;saving:boolean;onSave:(input:Record<string,unknown>)=>Promise<void>}){
 const [value,setValue]=useState(String(order)),[error,setError]=useState("");
 async function save(input:Record<string,unknown>){setError("");try{await onSave({id,...input});}catch(cause){setError(cause instanceof Error?cause.message:"Could not save order.");}}
 return <div className="mt-4 rounded-xl border bg-slate-50 p-4"><div className="flex flex-wrap items-end gap-3"><button type="button" aria-pressed={pinned} disabled={saving} onClick={()=>void save({is_pinned:!pinned})} className="rounded-xl border bg-white px-4 py-3 font-bold disabled:opacity-50">{pinned?"Unpin influencer":"Pin to top"}</button>
 <label className="text-sm font-bold">Manual position<input type="number" min={0} max={100000} value={value} onChange={event=>setValue(event.target.value)} className="mt-1 block w-32 rounded-xl border p-3"/></label><button type="button" disabled={saving||value===""||!Number.isInteger(Number(value))||Number(value)<0||Number(value)>100000} onClick={()=>void save({display_order:Number(value)})} className="rounded-xl bg-slate-950 px-4 py-3 font-bold text-white disabled:opacity-50">Save position</button></div>{error&&<p role="alert" className="mt-3 text-red-800">{error}</p>}</div>;
}
