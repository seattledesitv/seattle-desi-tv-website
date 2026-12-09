"use client";
import {useInfluencerBriefForm} from "../../hooks/useInfluencerBriefForm";
import InfluencerBriefForm from "./InfluencerBriefForm";
import BriefHumanVerification from "./BriefHumanVerification";
export default function InfluencerBriefRequest(){
 const state=useInfluencerBriefForm();
 return <InfluencerBriefForm values={state.values} profiles={state.profiles} ready={state.ready} saving={state.saving} error={state.error||state.shortlist.error} reference={state.reference} onSet={state.set} onToggle={state.shortlist.toggle} onSubmit={()=>void state.submit()} verification={<BriefHumanVerification key={state.captchaKey} onChange={state.setToken}/>}/>;
}
