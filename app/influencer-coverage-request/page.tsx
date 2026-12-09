import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import InfluencerBriefRequest from "../components/influencerBriefs/InfluencerBriefRequest";
export default function InfluencerCoverageRequestPage(){
 return <main className="min-h-screen bg-slate-50 text-slate-950"><SiteHeader/><section className="bg-[#050b18] px-6 py-12 text-white"><div className="mx-auto max-w-5xl"><p className="font-black uppercase text-pink-300">SDTV influencer collaborations</p><h1 className="mt-3 text-4xl font-black md:text-6xl">Find the right creators for your campaign</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">Choose preferred creators or let SDTV recommend a match. Our team will review your requirements and coordinate next steps.</p><a href="/influencers" className="mt-5 inline-block font-bold text-pink-200">← Browse influencers</a></div></section><section className="mx-auto max-w-5xl px-6 py-10"><InfluencerBriefRequest/></section><SiteFooter/></main>;
}
