"use client";
import ContactConversationHistory from "../components/contactRequests/ContactConversationHistory";
import {usePublicContactConversation} from "../hooks/usePublicContactConversation";
export default function ContactConversationPage(){
 const state=usePublicContactConversation();
 return <main className="min-h-screen bg-slate-950 px-4 py-10"><div className="mx-auto max-w-3xl space-y-5 rounded-3xl bg-white p-6 text-slate-950 md:p-9">
 <h1 className="text-3xl font-black">Your conversation with the team</h1><p className="text-sm text-slate-600">This is a private reply link. Please do not share or forward it.</p>
 {state.error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{state.error}</p>}{state.notice&&<p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">{state.notice}</p>}
 {state.loading?<p role="status">Loading conversation…</p>:state.conversation&&<>
 <section className="rounded-xl bg-slate-50 p-4"><p className="font-black">Your original request · {state.conversation.request.interest}</p><p className="mt-2 whitespace-pre-wrap">{state.conversation.request.message}</p></section>
 <ContactConversationHistory messages={state.conversation.messages}/>
 <label className="block font-black">Your reply<textarea disabled={state.busy||state.uncertain} value={state.message} maxLength={5000} onChange={event=>state.setMessage(event.target.value)} className="mt-2 min-h-36 w-full rounded-xl border p-3 font-normal" placeholder="Write your reply to the team"/></label>
 <div className="flex flex-wrap gap-3"><button type="button" disabled={state.busy||state.message.trim().length<2} onClick={()=>void state.send()} className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white disabled:opacity-50">{state.busy?"Saving reply…":state.uncertain?"Retry same reply":"Send reply"}</button><button disabled={state.busy} onClick={()=>void state.refresh()} className="rounded-xl border px-4 py-3 font-bold">Refresh conversation</button></div>
 <p className="text-sm text-slate-500">Replies stay with your original request. You can return using the email link until it expires.</p>
 </>}
 </div></main>;
}
