"use client";

import { useEffect, useMemo, useState } from "react";
import StudioHeader from "../../components/StudioHeader";
import ContactConversationPanel from "../../components/contactRequests/ContactConversationPanel";
import {ContactConversationService} from "../../lib/contactRequests/services/conversationClientService";
import type {ConversationSummary} from "../../lib/contactRequests/conversationTypes";
import ContactRequestForwardPanel from "../../components/contactRequests/ContactRequestForwardPanel";
import { ContactForwardClientService } from "../../lib/contactRequests/services/contactForwardClientService";
import { MAX_HANDOFF_REQUESTS } from "../../lib/contactRequests/types";
import { getSupabaseBrowserClient } from "../../lib/supabaseBrowser";
import { isAdminRole, resolveUserRole } from "../../lib/roles";
import { useCurrentSite } from "../../lib/sites/SiteContext";

const supabase = getSupabaseBrowserClient();

const STATUSES = ["new", "reviewing", "shared_with_onboarding_team", "onboarding_completed", "responded", "closed"];

type ContactRequest = {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  interest?: string | null;
  message?: string | null;
  source?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

function dateTimeText(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function normalize(value?: string | null) {
  return String(value || "").trim();
}

function label(value?: string | null) {
  return normalize(value).replaceAll("_", " ") || "—";
}

function statusClass(status?: string | null) {
  const value = normalize(status || "new").toLowerCase();
  if (value === "new") return "bg-pink-50 text-pink-700";
  if (value === "reviewing") return "bg-yellow-50 text-yellow-800";
  if (value === "shared_with_onboarding_team") return "bg-blue-100 text-blue-800";
  if (value === "onboarding_completed") return "bg-emerald-100 text-emerald-800";
  if (value === "responded") return "bg-green-50 text-green-700";
  if (value === "closed") return "bg-slate-100 text-slate-600";
  return "bg-slate-100 text-slate-700";
}

export default function StudioContactRequestsPage() {
  const site = useCurrentSite();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Checking access...");
  const [actionMessage, setActionMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState("");
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [interestFilter, setInterestFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [selectedIds,setSelectedIds]=useState<string[]>([]);
  const [forwardOpen,setForwardOpen]=useState(false);
  const [forwardMessage,setForwardMessage]=useState("");
  const [conversationId,setConversationId]=useState<string|null>(null);
  const [conversationSummaries,setConversationSummaries]=useState<ConversationSummary[]>([]);
  const [conversationError,setConversationError]=useState("");
  const canAccess = Boolean(user && isAdminRole(role));
  const selectedRequests=requests.filter(request=>selectedIds.includes(request.id));

  const interests = useMemo(() => {
    const values = requests.map((request) => normalize(request.interest)).filter(Boolean);
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    return requests.filter((request) => {
      const interestMatches = interestFilter === "all" || normalize(request.interest) === interestFilter;
      const statusMatches = statusFilter === "all" || normalize(request.status || "new") === statusFilter;
      if (!interestMatches || !statusMatches) return false;
      if (!needle) return true;
      return [request.name, request.email, request.phone, request.interest, request.message, request.source, request.status].some((value) => String(value || "").toLowerCase().includes(needle));
    });
  }, [requests, interestFilter, statusFilter, searchText]);

  async function loadData(checkCompletion = false) {
    if (!site.id) return;
    setActionMessage("");
    if (checkCompletion) {
      try {
        const synced = await ContactForwardClientService.syncCompletion();
        if (synced.updated_count) setActionMessage("Automatically marked " + synced.updated_count + " request(s) as onboarding completed from approved team access.");
      } catch (error) { setActionMessage(error instanceof Error ? error.message : "Automatic onboarding check failed. Manual status updates are still available."); }
    }
    const result = await supabase
      .from("contact_requests")
      .select("id,name,email,phone,interest,message,source,status,created_at,updated_at")
      .eq("site_id", site.id)
      .order("created_at", { ascending: false });

    if (result.error) {
      setActionMessage(`Could not load contact requests: ${result.error.message}. If records exist in SQL but not here, run supabase/contact-requests-admin-workflow.sql.`);
      setRequests([]);
      return;
    }

    setRequests(result.data || []);
    try {const result=await ContactConversationService.summaries();setConversationSummaries(result.summaries);setConversationError("");}
    catch(error){setConversationError(error instanceof Error?error.message:"Could not load conversation indicators.");}
    return result.data || [];
  }

  async function updateStatus(id: string, status: string) {
    if (!site.id) return;
    setActionMessage("");
    const { error } = await supabase.from("contact_requests").update({ status, updated_at: new Date().toISOString() }).eq("site_id", site.id).eq("id", id);
    if (error) setActionMessage(`Could not update status: ${error.message}. Run supabase/contact-requests-admin-workflow.sql if needed.`);
    else { setActionMessage(`Request marked ${label(status)}.`); await loadData(); }
  }

  async function init() {
    setSelectedIds([]);setForwardOpen(false);setForwardMessage("");setConversationId(null);
    setLoading(true);
    setMessage("Checking access...");
    const sessionResult = await supabase.auth.getSession();
    const currentUser = sessionResult.data?.session?.user || null;
    setUser(currentUser);

    if (!currentUser) {
      setRole("");
      setMessage("Please login to access contact requests.");
      setLoading(false);
      return;
    }

    const nextRole = await resolveUserRole(supabase, currentUser);
    setRole(nextRole);

    if (!isAdminRole(nextRole)) {
      setMessage("This account does not have contact request access.");
      setLoading(false);
      return;
    }

    const loaded=await loadData(true);
    const linkedRequest=new URLSearchParams(window.location.search).get("request");
    if(linkedRequest&&loaded?.some(request=>request.id===linkedRequest))setConversationId(linkedRequest);
    setMessage("");
    setLoading(false);
  }

  useEffect(() => { init(); }, [site.id]);

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <StudioHeader />
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-black">Contact Requests</h1>
            <p className="text-slate-300 mt-2">Review volunteer, intern, RJ, VJ, sponsorship, influencer coverage, and general website inquiries.</p>
            <p className="mt-2 text-sm text-slate-400">Opening or refreshing checks team-joining requests against approved team access using the same email. You can also mark onboarding completed manually.</p>
            {user?.email && <p className="text-slate-400 text-sm mt-2">Logged in as {user.email} · Role: {role || "none"}</p>}
          </div>
          <button disabled={forwardOpen||Boolean(conversationId)} onClick={init} className="bg-white text-slate-950 px-5 py-3 rounded-xl font-bold">Refresh</button>
        </div>

        {loading && <div className="bg-white/10 rounded-2xl p-6">{message}</div>}
        {!loading && !canAccess && <div className="bg-white text-slate-950 rounded-2xl p-8">{message}</div>}

        {!loading && canAccess && (
          <div className="space-y-5">
            {actionMessage && <div className="bg-yellow-100 text-yellow-900 rounded-2xl p-4 font-bold">{actionMessage}</div>}

            <section className="grid md:grid-cols-[1fr_auto_auto_auto] gap-4 bg-white/10 border border-white/10 rounded-2xl p-5 items-end">
              <div>
                <p className="text-slate-300 text-sm font-bold uppercase tracking-wide">Total requests</p>
                <p className="text-4xl font-black">{requests.length}</p>
              </div>
              <label className="block">
                <span className="text-sm text-slate-300 font-bold">Filter by interest</span>
                <select value={interestFilter} onChange={(event) => setInterestFilter(event.target.value)} className="mt-2 w-full md:w-60 rounded-xl px-4 py-3 text-slate-950 font-bold">
                  <option value="all">All interests</option>
                  {interests.map((interest) => <option key={interest} value={interest}>{interest}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-slate-300 font-bold">Status</span>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 w-full md:w-44 rounded-xl px-4 py-3 text-slate-950 font-bold">
                  <option value="all">All statuses</option>
                  {STATUSES.map((status) => <option key={status} value={status}>{label(status)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm text-slate-300 font-bold">Search</span>
                <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Name, email, phone..." className="mt-2 w-full md:w-72 rounded-xl px-4 py-3 text-slate-950 font-bold" />
              </label>
            </section>

            {conversationError&&<p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">{conversationError}</p>}
            {conversationId&&<ContactConversationPanel key={conversationId} requestId={conversationId} onClose={()=>setConversationId(null)} onUpdated={()=>void loadData()}/>}
            {forwardMessage&&<p role="status" className="rounded-2xl bg-green-100 p-4 font-bold text-green-900">{forwardMessage}</p>}
            <section aria-label="Select requests for onboarding" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/10 p-5">
              <div><p className="font-black">{selectedIds.length} selected</p><p className="mt-1 text-sm text-slate-300">Up to {MAX_HANDOFF_REQUESTS} requests per handoff.{selectedIds.some(id=>!filteredRequests.some(row=>row.id===id))?" Some selected requests are outside the current filter.":""}</p></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={forwardOpen||!filteredRequests.length} onClick={()=>setSelectedIds(current=>[...new Set([...current,...filteredRequests.map(row=>row.id)])].slice(0,MAX_HANDOFF_REQUESTS))} className="rounded-xl border border-white/30 px-4 py-2 font-bold disabled:opacity-50">{filteredRequests.length>MAX_HANDOFF_REQUESTS?"Add first 50 shown":"Select all shown"}</button>
                <button type="button" disabled={forwardOpen||!selectedIds.length} onClick={()=>setSelectedIds([])} className="rounded-xl border border-white/30 px-4 py-2 font-bold disabled:opacity-50">Clear selection</button>
                <button type="button" disabled={forwardOpen||!selectedIds.length} onClick={()=>{setForwardMessage("");setForwardOpen(true);}} className="rounded-xl bg-pink-600 px-5 py-2 font-black text-white disabled:opacity-50">Send selected to onboarding team</button>
              </div>
            </section>
            {forwardOpen&&<ContactRequestForwardPanel key={selectedIds.slice().sort().join(",")} requests={selectedRequests} onClose={()=>setForwardOpen(false)}
              onSent={result=>{setForwardOpen(false);setSelectedIds([]);setForwardMessage("Sent "+result.request_count+" request(s) to "+result.recipient_count+" team member(s) for onboarding.");}}/>}
            <section className="grid gap-4">
              {filteredRequests.map((request) => {
                const summary=conversationSummaries.find(row=>row.request_id===request.id);
                return <article key={request.id} className="bg-white text-slate-950 rounded-2xl p-5 shadow-xl">
                  <label className="mb-4 flex items-center gap-3 text-sm font-black text-pink-700">
                    <input type="checkbox" aria-label={"Select request from "+(request.name||"Unnamed contact")+" ("+(request.email||request.id)+")"}
                      checked={selectedIds.includes(request.id)} disabled={forwardOpen||(!selectedIds.includes(request.id)&&selectedIds.length>=MAX_HANDOFF_REQUESTS)}
                      onChange={event=>setSelectedIds(current=>event.target.checked?(current.length<MAX_HANDOFF_REQUESTS?[...new Set([...current,request.id])]:current):current.filter(id=>id!==request.id))}/>
                    Select for onboarding handoff
                  </label>
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <h2 className="text-2xl font-black">{request.name || "Unnamed contact"}</h2>
                        {summary?.awaiting_team&&<span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-black text-blue-900">Needs reply</span>}
                        {request.interest && <span className="bg-pink-50 text-pink-600 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wide">{request.interest}</span>}
                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wide ${statusClass(request.status)}`}>{label(request.status || "new")}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-600 mt-2">
                        {request.email && <a href={`mailto:${request.email}`} className="font-bold text-pink-600">{request.email}</a>}
                        {request.phone && <a href={`tel:${request.phone}`} className="font-bold text-slate-800">{request.phone}</a>}
                        {request.created_at && <span>{dateTimeText(request.created_at)}</span>}
                        {request.source && <span>Source: {label(request.source)}</span>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={forwardOpen||Boolean(conversationId)} onClick={()=>{setConversationId(request.id);window.scrollTo({top:0,behavior:"smooth"});}} className="bg-pink-600 text-white px-4 py-2 rounded-xl font-bold text-sm disabled:opacity-50">{summary?"Respond / history":"Respond"}</button>
                      {request.phone && <a href={`tel:${request.phone}`} className="bg-slate-900 text-white px-4 py-2 rounded-xl font-bold text-sm">Call</a>}
                      <button onClick={() => updateStatus(request.id, "reviewing")} className="bg-yellow-100 text-yellow-900 px-4 py-2 rounded-xl font-bold text-sm">Reviewing</button>
                      <button onClick={() => updateStatus(request.id, "shared_with_onboarding_team")} className="bg-blue-100 text-blue-900 px-4 py-2 rounded-xl font-bold text-sm">Shared with onboarding team</button>
                      <button onClick={() => updateStatus(request.id, "onboarding_completed")} className="bg-emerald-100 text-emerald-900 px-4 py-2 rounded-xl font-bold text-sm">Onboarding completed</button>
                      <button onClick={() => updateStatus(request.id, "closed")} className="bg-slate-100 text-slate-900 px-4 py-2 rounded-xl font-bold text-sm">Close</button>
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-gray-700 leading-relaxed">{request.message || "No message provided."}</p>
                </article>;
              })}
              {filteredRequests.length === 0 && <div className="bg-white text-slate-950 rounded-2xl p-8">No contact requests found. If records exist in Supabase SQL, run <b>supabase/contact-requests-admin-workflow.sql</b> to allow admin reads.</div>}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
