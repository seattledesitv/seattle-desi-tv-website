"use client";
import InfluencerBriefReview from "../influencerBriefs/InfluencerBriefReview";
import CommunicationEditor from "../influencers/CommunicationEditor";
import ContactConversationHistory from "./ContactConversationHistory";
import {useContactConversation} from "../../hooks/useContactConversation";
export default function ContactConversationPanel({requestId,onClose,onUpdated}:{requestId:string;onClose:()=>void;onUpdated:()=>void}){
 const state=useContactConversation(requestId,onUpdated);
 return <section aria-label="Respond to contact request" className="rounded-2xl border border-pink-200 bg-white p-6 text-slate-950 shadow-xl">
 <div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-2xl font-black">Respond &amp; conversation</h2><p className="mt-2 text-sm text-slate-600">Send from Studio. Every email includes a private website reply button, valid for 30 days.</p></div><button disabled={state.busy} onClick={onClose} className="rounded-xl border px-4 py-2 font-bold">Close conversation</button></div>
 {state.error&&<p role="alert" className="my-4 rounded-xl bg-red-50 p-3 text-red-800">{state.error}</p>}{state.notice&&<p role="status" className="my-4 rounded-xl bg-green-50 p-3 text-green-800">{state.notice}</p>}
 {state.loading?<p role="status" className="py-5">Loading conversation…</p>:state.conversation&&<>
 <div className="my-5 rounded-xl bg-slate-50 p-4"><p className="font-black">{state.conversation.request.name||"Contact"} · {state.conversation.request.email||"No email address"}</p><p className="text-sm">{state.conversation.request.interest}</p><p className="mt-3 whitespace-pre-wrap">{state.conversation.request.message}</p></div>
 {state.conversation.request.interest?.includes("Influencer Coverage")&&<InfluencerBriefReview requestId={requestId}/>}
 <ContactConversationHistory messages={state.conversation.messages} busy={state.busy} onRetry={id=>void state.retry(id)}/>
 <fieldset disabled={state.busy||state.uncertain} className="mt-6 space-y-4"><legend className="text-xl font-black">Write a response</legend>
 <label className="block font-bold">Email subject<input value={state.subject} maxLength={200} onChange={event=>state.setSubject(event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal"/></label>
 <div inert={state.busy||state.uncertain}><CommunicationEditor value={state.body} onChange={state.setBody}/></div>
 </fieldset>
 {!state.configured&&<p className="mt-3 text-amber-900">Email sending is not configured.</p>}
 <p className="mt-3 text-sm text-slate-500">Website replies are tracked here. Replies sent directly to an email inbox are not imported into this conversation.</p>
 <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={state.busy||!state.configured||!state.body||!state.conversation.request.email} onClick={()=>void state.send()} className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white disabled:opacity-50">{state.busy?"Saving / sending…":state.uncertain?"Retry unchanged message":"Send response email"}</button>
 <button type="button" disabled={state.busy} onClick={()=>void state.load()} className="rounded-xl border px-4 py-3 font-bold">Refresh conversation</button>
 <button type="button" disabled={state.busy} onClick={()=>void state.process()} className="rounded-xl border px-4 py-3 font-bold">Retry queued emails</button>
 <button type="button" disabled={state.busy} onClick={()=>void state.revoke()} className="rounded-xl border px-4 py-3 text-sm font-bold">Revoke existing reply links</button></div>
 </>}
 </section>;
}
