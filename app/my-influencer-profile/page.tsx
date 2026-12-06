"use client";
import MyHubHeader from "../components/MyHubHeader";
import SiteFooter from "../components/SiteFooter";
import InfluencerProfileEditor from "../components/influencers/InfluencerProfileEditor";
import { useInfluencerProfiles } from "../hooks/useInfluencerProfiles";
export default function MyInfluencerProfilePage(){
 const data=useInfluencerProfiles(true);
 return <main className="min-h-screen bg-slate-950 text-white"><MyHubHeader/><div className="mx-auto max-w-5xl px-6 py-10"><h1 className="text-4xl font-black">My Influencer Profile</h1><p className="my-4 text-slate-300">Choose your photo, update your details, and manage your contact preferences. New profiles need approval before appearing publicly.</p><a href="/my-influencer-communications" className="mb-6 inline-block rounded-xl bg-pink-600 px-5 py-3 font-black">My communications →</a>
 {data.error?<div role="alert" className="my-4 rounded-xl bg-red-50 p-4 text-red-900">{data.error} <a href="/login?next=%2Fmy-influencer-profile" className="underline">Sign in</a></div>:data.loading?<p>Loading your profile…</p>:<>
 {(data.profiles.length?data.profiles:[undefined]).map(p=><div key={p?.id||"new"} className="mb-5">{p&&<p className="mb-3">Status: {p.status}</p>}<InfluencerProfileEditor profile={p} saving={data.saving} onSave={data.save} onUpload={data.upload}/></div>)}
 </>}</div><SiteFooter/></main>;
}
