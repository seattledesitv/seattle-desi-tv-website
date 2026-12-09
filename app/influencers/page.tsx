"use client";

import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import SafeImage from "../components/SafeImage";
import {orderInfluencers,type InfluencerDirectoryMode} from "../lib/influencers/directoryOrder";
import {useInfluencerShortlist} from "../hooks/useInfluencerShortlist";
import {InfluencerBriefService} from "../lib/influencerBriefs/services/briefClientService";
import type {PublicCreator} from "../lib/influencerBriefs/types";
import { useCurrentSite } from "../lib/sites/SiteContext";



type InfluencerProfile = PublicCreator;

const platformFields = [
  ["Instagram", "instagram_url"],
  ["TikTok", "tiktok_url"],
  ["YouTube", "youtube_url"],
  ["Website", "website_url"],
] as const;

function profilePlatforms(profile: InfluencerProfile) {
  return platformFields.filter(([, field]) => Boolean(profile[field])).map(([label]) => label);
}

function SocialLink({ href, label }: { href?: string | null; label: string }) {
  if (!href) return null;
  return <a href={href} target="_blank" rel="noreferrer" className="rounded-full bg-pink-50 px-3 py-2 text-xs font-black text-pink-700 transition hover:bg-pink-100">{label}</a>;
}

function Portrait({ profile, large = false }: { profile: InfluencerProfile; large?: boolean }) {
  const className = large ? "h-full min-h-72 w-full object-cover" : "h-full w-full object-cover transition duration-300 group-hover:scale-105";
  return profile.photo_url ? <SafeImage src={profile.photo_url} alt={profile.full_name} className={className} fallbackClassName="grid h-full w-full place-items-center bg-pink-50 text-6xl font-black text-pink-600" fallbackLabel={profile.full_name.charAt(0)} widthHint={large ? 900 : 600} /> : <div className="grid h-full w-full place-items-center bg-gradient-to-br from-pink-50 to-pink-100 text-6xl font-black text-pink-600">{profile.full_name.charAt(0)}</div>;
}

function InfluencerCard({ profile, onView, chosen, onToggle }: { profile: InfluencerProfile; onView: () => void; chosen:boolean; onToggle:()=>void }) {
  return <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
    <div className="grid min-h-56 grid-cols-[44%_1fr] gap-4 p-4">
      <div className="overflow-hidden rounded-2xl bg-pink-50"><Portrait profile={profile} /></div>
      <div className="flex min-w-0 flex-col py-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><h2 className="break-words text-xl font-black leading-tight">{profile.full_name}</h2><p className="mt-2 text-sm font-bold text-slate-500">⌖ {profile.city || "Washington"}</p></div>
          {profile.is_pinned&&<span className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-bold text-yellow-900">Featured</span>}
          {profile.follower_count && <span className="shrink-0 rounded-xl bg-yellow-50 px-2.5 py-2 text-center text-sm font-black text-yellow-900">{profile.follower_count}<span className="block text-[9px] font-bold uppercase">followers</span></span>}
        </div>
        {profile.niche && <span className="mt-3 w-fit rounded-full bg-pink-50 px-3 py-1.5 text-xs font-black text-pink-700">{profile.niche}</span>}
        <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-600">{profile.bio || "Community creator sharing local stories, culture, and meaningful connections."}</p>
      </div>
    </div>
    <div className="mt-auto px-4 pb-4">
      <div className="flex min-h-9 flex-wrap gap-2">{platformFields.map(([label, field]) => <SocialLink key={label} href={profile[field]} label={label} />)}</div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={onView} className="rounded-xl border border-slate-300 px-3 py-3 text-sm font-black text-slate-950 hover:border-pink-300">View Profile</button>
        <button type="button" disabled={!profile.collaboration_available} aria-pressed={chosen} onClick={onToggle} className="rounded-xl bg-pink-600 px-3 py-3 text-center text-sm font-black text-white hover:bg-pink-700 disabled:opacity-50">{!profile.collaboration_available?"Not accepting requests":chosen?"Selected ✓":"Select for collaboration"}</button>
      </div>
      <a href={`/manage-listing?type=influencer&id=${profile.id}&name=${encodeURIComponent(profile.full_name)}`} className="mt-4 block border-t pt-3 text-center text-xs font-bold text-slate-500 hover:text-pink-700">Claim or update this profile</a>
    </div>
  </article>;
}

function ProfileModal({ profile, onClose, chosen, onToggle, requestHref }: { profile: InfluencerProfile; onClose: () => void; chosen:boolean;onToggle:()=>void;requestHref:string }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", close);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", close); document.body.style.overflow = oldOverflow; };
  }, [onClose]);
  return <div role="dialog" aria-modal="true" aria-label={`${profile.full_name} profile`} className="fixed inset-0 z-[1000] grid place-items-center overflow-y-auto bg-slate-950/80 p-4" onClick={onClose}>
    <div className="relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-[minmax(280px,42%)_1fr]" onClick={(event) => event.stopPropagation()}>
      <button type="button" onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-white px-4 py-2 text-sm font-black shadow">Close ×</button>
      <div className="min-h-80 overflow-hidden bg-pink-50"><Portrait profile={profile} large /></div>
      <div className="p-7 md:p-10">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-pink-600">Creator Profile</p>
        <h2 className="mt-3 text-3xl font-black">{profile.full_name}</h2>
        <div className="mt-3 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-black">{profile.city || "Washington"}</span>{profile.niche && <span className="rounded-full bg-pink-50 px-3 py-2 text-xs font-black text-pink-700">{profile.niche}</span>}{profile.follower_count && <span className="rounded-full bg-yellow-50 px-3 py-2 text-xs font-black text-yellow-900">{profile.follower_count} followers</span>}</div>
        <p className="mt-6 whitespace-pre-line leading-7 text-slate-600">{profile.bio || "Community creator sharing local stories, culture, and meaningful connections."}</p>
        <div className="mt-6 flex flex-wrap gap-2">{platformFields.map(([label, field]) => <SocialLink key={label} href={profile[field]} label={label} />)}</div>
        <div className="mt-7 flex flex-wrap gap-3"><button type="button" disabled={!profile.collaboration_available} aria-pressed={chosen} onClick={onToggle} className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white disabled:opacity-50">{chosen?"Remove from shortlist":"Select for collaboration"}</button><a href={requestHref} className="rounded-xl border px-5 py-3 font-bold">Continue to requirements</a></div>
      </div>
    </div>
  </div>;
}

export default function InfluencersPage() {
  const site = useCurrentSite();
  const [profiles, setProfiles] = useState<InfluencerProfile[]>([]);
  const [ready,setReady]=useState(false);
  const shortlist=useInfluencerShortlist(profiles,ready);
  const [message, setMessage] = useState("Loading approved influencers...");
  const [search, setSearch] = useState("");
  const [niche, setNiche] = useState("");
  const [platform, setPlatform] = useState("");
  const [location, setLocation] = useState("");
  const [followerOrder, setFollowerOrder] = useState("");
  const [selected, setSelected] = useState<InfluencerProfile | null>(null);

  async function loadProfiles() {
    setReady(false);
    try {const result=await InfluencerBriefService.profiles();setProfiles(result.profiles);setReady(true);setMessage(result.profiles.length ? "Showing "+result.profiles.length+" "+site.shortName+" influencer(s)." : "No approved public influencers yet.");}
    catch(error){setProfiles([]);setMessage(error instanceof Error?error.message:"Could not load influencers.");}
  }

  useEffect(() => { loadProfiles(); }, [site.id]);

  const niches = useMemo(() => Array.from(new Set(profiles.map((profile) => profile.niche).filter(Boolean) as string[])).sort(), [profiles]);
  const locations = useMemo(() => Array.from(new Set(profiles.map((profile) => profile.city || "Washington"))).sort(), [profiles]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = profiles.filter((profile) => (!query || `${profile.full_name} ${profile.bio || ""} ${profile.niche || ""} ${profile.city || ""}`.toLowerCase().includes(query)) && (!niche || profile.niche === niche) && (!location || (profile.city || "Washington") === location) && (!platform || profilePlatforms(profile).some((item) => item === platform)));
    if (followerOrder) return orderInfluencers(rows,followerOrder as InfluencerDirectoryMode);
    return rows;
  }, [profiles, search, niche, location, platform, followerOrder]);

  return <main className="min-h-screen bg-slate-50 text-slate-950">
    <SiteHeader />
    <section className="bg-[#050b18] px-6 py-12 text-white md:px-10"><div className="mx-auto max-w-7xl"><p className="text-sm font-black uppercase tracking-wide text-pink-300">{site.shortName} Influencer Network</p><h1 className="mt-3 text-4xl font-black md:text-6xl">Influencers in {site.city}</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">Discover creators who support community events, local businesses, culture, food, fashion, arts, and South Asian stories across {site.city}.</p><div className="mt-8 flex flex-wrap gap-3"><a href="/my-influencer-profile" className="rounded-xl bg-pink-600 px-5 py-3 font-black text-white">Create or Edit My Profile</a><a href={shortlist.href} className="rounded-xl bg-white px-5 py-3 font-black text-slate-950">Request Business Coverage</a><a href="/events" className="rounded-xl border border-white/40 px-5 py-3 font-black text-white">Find Events</a></div></div></section>
    <section className="mx-auto max-w-7xl px-6 py-10 md:px-10">
      <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-black uppercase tracking-wide text-pink-600">Meet local creators</p><h2 className="mt-2 text-3xl font-black">Approved Influencer Directory</h2><p className="mt-2 text-slate-500">{message}</p></div><a href="/contact?interest=partnership" className="text-sm font-black text-pink-600">Partner with {site.shortName} →</a></div>
      <div className="mb-8 grid gap-3 rounded-3xl border bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[2fr_repeat(4,1fr)]">
        <label className="relative"><span className="sr-only">Search creators</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators" className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-pink-500" /></label>
        <select aria-label="Filter by niche" value={niche} onChange={(event) => setNiche(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-3"><option value="">All niches</option>{niches.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Filter by platform" value={platform} onChange={(event) => setPlatform(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-3"><option value="">All platforms</option>{platformFields.map(([label]) => <option key={label}>{label}</option>)}</select>
        <select aria-label="Filter by location" value={location} onChange={(event) => setLocation(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-3"><option value="">All locations</option>{locations.map((item) => <option key={item}>{item}</option>)}</select>
        <select aria-label="Sort influencers" value={followerOrder} onChange={(event) => setFollowerOrder(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-3"><option value="">SDTV recommended order</option><option value="followers_desc">Followers: highest first</option><option value="followers_asc">Followers: lowest first</option><option value="name">Name: A–Z</option><option value="newest">Newest profiles</option></select>
      </div>
      <p className="mb-5 text-sm text-slate-500">Featured creators stay first. Other results follow the selected order.</p>
      {shortlist.error&&<p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-800">{shortlist.error}</p>}
      {shortlist.ids.length>0&&<section aria-label="Your influencer shortlist" className="sticky top-4 z-30 mb-6 rounded-2xl border border-pink-200 bg-white p-4 shadow-xl"><div className="flex flex-wrap items-center justify-between gap-3"><p className="font-black">{shortlist.ids.length}/10 influencers selected</p><div className="flex gap-3"><button onClick={shortlist.clear} className="rounded-xl border px-4 py-2 font-bold">Clear shortlist</button><a href={shortlist.href} className="rounded-xl bg-pink-600 px-4 py-2 font-black text-white">Share requirements with SDTV →</a></div></div><div className="mt-3 flex flex-wrap gap-2">{shortlist.selected.map(row=><button key={row.id} onClick={()=>shortlist.toggle(row.id)} aria-label={"Remove "+row.full_name} className="rounded-full bg-pink-50 px-3 py-1 text-sm font-bold text-pink-800">{row.full_name} ×</button>)}</div><p className="mt-3 text-sm text-slate-500">SDTV will coordinate your request. Availability and bookings are confirmed separately.</p></section>}
      {filtered.length === 0 ? <div className="rounded-3xl border bg-white p-8 text-slate-500">{profiles.length ? "No influencers match those filters." : message}</div> : <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">{filtered.map((profile) => <InfluencerCard key={profile.id} profile={profile} onView={() => setSelected(profile)} chosen={shortlist.ids.includes(profile.id)} onToggle={()=>shortlist.toggle(profile.id)} />)}</div>}
    </section>
    {selected && <ProfileModal profile={selected} onClose={() => setSelected(null)} chosen={shortlist.ids.includes(selected.id)} onToggle={()=>shortlist.toggle(selected.id)} requestHref={shortlist.href} />}
    <SiteFooter />
  </main>;
}
