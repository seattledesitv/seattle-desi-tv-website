import InfluencerOrderControls from "../app/components/influencers/InfluencerOrderControls";
import {orderInfluencers,influencerDirectoryModes,directoryModeLabels,type InfluencerDirectoryMode} from "../app/lib/influencers/directoryOrder";
import InfluencerBriefForm from "../app/components/influencerBriefs/InfluencerBriefForm";
import InfluencerBriefReview from "../app/components/influencerBriefs/InfluencerBriefReview";
import {useInfluencerBriefForm} from "../app/hooks/useInfluencerBriefForm";
import {useInfluencerShortlist} from "../app/hooks/useInfluencerShortlist";
import {InfluencerBriefService} from "../app/lib/influencerBriefs/services/briefClientService";
import {emptyInfluencerBrief} from "../app/lib/influencerBriefs/types";
import type {PublicCreator} from "../app/lib/influencerBriefs/types";
import ContactConversationPanel from "../app/components/contactRequests/ContactConversationPanel";
import PublicContactConversationPage from "../app/contact-conversation/page";
import {ContactConversationService} from "../app/lib/contactRequests/services/conversationClientService";
import type {ContactMessage} from "../app/lib/contactRequests/conversationTypes";
import ContactRequestForwardForm from "../app/components/contactRequests/ContactRequestForwardForm";
import { buildHandoffEmail } from "../app/lib/contactRequests/forwarding";
import type { HandoffPreview } from "../app/lib/contactRequests/types";
import InfluencerProfileEditor from "../app/components/influencers/InfluencerProfileEditor";
import InfluencerRecipientPicker from "../app/components/influencers/InfluencerRecipientPicker";
import CommunicationEditor from "../app/components/influencers/CommunicationEditor";
import type { InfluencerProfile } from "../app/lib/influencers/types";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import PressReleaseEditor from "../app/components/pressReleases/PressReleaseEditor";
import PressReleaseBody from "../app/components/pressReleases/PressReleaseBody";
import PressReleaseForm from "../app/components/pressReleases/PressReleaseForm";
import PressReleasePinControl from "../app/components/pressReleases/PressReleasePinControl";
import PinToTopControl from "../app/components/PinToTopControl";
import { sortEventListing } from "../app/lib/eventListingOrder";
import PressReleaseGallery from "../app/components/pressReleases/PressReleaseGallery";
import { SiteProvider } from "../app/lib/sites/SiteContext";

function Preview() {
  const [body, setBody] = useState("Existing release & community news\nSecond line");
  const [saved, setSaved] = useState("");
  return <main style={{ maxWidth: 900, margin: "30px auto", padding: 20 }}>
    <h1>Press release editor</h1>
    <PressReleaseEditor value={body} onChange={setBody} />
    <button onClick={() => setSaved(body)}>Save preview</button>
    <button onClick={() => setBody("")}>Reset body</button>
    <button onClick={() => setBody(saved)}>Reload saved body</button>
    <article aria-label="Published preview"><PressReleaseBody body={saved} /></article>
    <output data-testid="body">{body}</output>
  </main>;
}
function AttachmentPreview() {
  const [saved, setSaved] = useState("");
  const [uploaded, setUploaded] = useState(0);
  return <SiteProvider site={{ id: "test-site", code: "sea", slug: "seattle", name: "Seattle Desi TV", shortName: "SDTV", city: "Seattle", stateCode: "WA", timezone: "America/Los_Angeles", status: "active", settings: {}, hostname: "localhost", primaryHostname: "seattledesitv.com", source: "fallback" }}>
    <PressReleaseForm saving={false} error="" onCreate={async (input) => { setSaved(JSON.stringify(input)); }} onUpload={async (file) => {
      setUploaded((count) => count + 1);
      return `https://example.com/uploads/${file.name}`;
    }} />
    <output data-testid="saved-release">{saved}</output>
    <output data-testid="upload-count">{uploaded}</output>
  </SiteProvider>;
}
const galleryImages = Array.from({ length: 30 }, (_, i) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="hsl(${i * 12},45%,30%)"/><text x="600" y="420" text-anchor="middle" fill="white" font-size="72">Release photo ${i + 1}</text></svg>`));
function GalleryPreview() {
  const count = location.search === "?empty" ? 0 : location.search === "?single" ? 1 : 30;
  return <main style={{ maxWidth: 380, margin: "30px auto" }}><PressReleaseGallery images={galleryImages.slice(0, count)} title="Seattle community celebration" siteName="Seattle Desi TV" /></main>;
}
function PinPreview() {
  const [rows, setRows] = useState([{ id: "recent", pinned: false, date: 3 }, { id: "older", pinned: false, date: 1 }]);
  const [fail, setFail] = useState(false);
  return <main>
    <button onClick={() => setFail(!fail)}>Toggle failed save</button>
    {[...rows].sort((a,b) => Number(b.pinned)-Number(a.pinned) || b.date-a.date).map(row => <article key={row.id} aria-label={row.id}>
      <h2>{row.id}</h2>
      <PressReleasePinControl pinned={row.pinned} saving={false} onToggle={async value => {
        if (fail) throw new Error("Pin save failed. Try again.");
        setRows(current => current.map(item => item.id===row.id ? {...item,pinned:value} : item));
      }} />
    </article>)}
  </main>;
}
function EventOrderPreview() {
 const [rows,setRows]=useState([
  {id:"multi",date:"2026-12-01",end_date:"2026-12-31",is_pinned:false},
  {id:"single",date:"2026-12-20",end_date:null,is_pinned:false}
 ]);
 const [fail,setFail]=useState(false);
 return <main>
  <button onClick={()=>setFail(!fail)}>Toggle event pin failure</button>
  {sortEventListing(rows).map(row=><article key={row.id} aria-label={row.id}>
   <h2>{row.id}</h2>
   <PinToTopControl pinned={row.is_pinned} saving={false} onToggle={async value=>{
    if(fail) throw new Error("Event pin could not be saved.");
    setRows(current=>current.map(item=>item.id===row.id?{...item,is_pinned:value}:item));
   }}/>
  </article>)}
 </main>;
}
function InfluencerPreview(){
 const [ids,setIds]=useState<string[]>([]),[saved,setSaved]=useState(""),[body,setBody]=useState("<p>Hello creators</p>");
 const profiles=[{id:"one",full_name:"Asha",email:"asha@example.com",city:"Seattle",niche:"Food",status:"approved"},{id:"two",full_name:"Ravi",email:"ravi@example.com",city:"Bellevue",niche:"Culture",status:"approved"},{id:"three",full_name:"Opted Out",email:"no@example.com",status:"approved",receive_announcements:false}] as InfluencerProfile[];
 return <main className="mx-auto max-w-4xl p-5"><InfluencerRecipientPicker profiles={profiles} kind="announcement" selected={ids} onChange={setIds}/><output data-testid="selected">{ids.join(",")}</output><CommunicationEditor value={body} onChange={setBody} onUpload={async()=> "https://example.com/photo.jpg"}/><output data-testid="email-body">{body}</output><InfluencerProfileEditor admin saving={false} onSave={async input=>{setSaved(JSON.stringify(input));}} onUpload={async()=> "https://example.com/profile.jpg"}/><output data-testid="saved-profile">{saved}</output></main>;
}

function ContactForwardPreview(){
 const requests=[{id:"one",name:"First Applicant",email:"first-applicant@example.com",phone:"+14255550123",interest:"Volunteer",message:"Please help me join."},{id:"two",name:"Second Applicant",email:"second-applicant@example.com",interest:"RJ",message:"Interested in radio."}];
 const team=[{id:"lead",name:"Onboarding Lead",email:"onboarding@example.com",title:"Team onboarding"},{id:"helper",name:"Team Helper",email:"helper@example.com",title:"Volunteer coordinator"}];
 const [recipientIds,setRecipientIds]=useState<string[]>([]),[subject,setSubject]=useState(""),[note,setNote]=useState(""),[preview,setPreview]=useState<HandoffPreview|null>(null),[error,setError]=useState(""),[fail,setFail]=useState(false),[result,setResult]=useState("");
 return <main className="mx-auto max-w-4xl p-5"><button onClick={()=>setFail(!fail)}>Simulate send failure</button><ContactRequestForwardForm requests={requests} team={team} loading={false} configured busy={false} error={error} recipientIds={recipientIds} subject={subject} note={note} preview={preview}
 onRecipients={setRecipientIds} onSubject={setSubject} onNote={setNote} onBack={()=>setPreview(null)} onClose={()=>setPreview(null)} onReload={()=>{}}
 onPreview={()=>{const email=buildHandoffEmail({requests,siteName:"Seattle Desi TV",siteShortName:"SDTV",hostname:"www.seattledesitv.com",senderEmail:"admin@example.com",timezone:"America/Los_Angeles",subject,note});setPreview({...email,fingerprint:"test",prepared_at:new Date().toISOString(),request_ids:requests.map(r=>r.id),request_count:2,recipients:team.filter(t=>recipientIds.includes(t.id))});}}
 onSend={()=>{if(fail){setError("Delivery interrupted. Retry this reviewed handoff.");return;}setResult(JSON.stringify({request_ids:requests.map(r=>r.id),to:team.filter(t=>recipientIds.includes(t.id)).map(t=>t.email)}));}}/><output data-testid="forward-result">{result}</output></main>;
}


const conversationRequestId="11111111-aaaa-aaaa-aaaa-111111111111";
const conversationFixtureMessages:ContactMessage[]=[];
let conversationFixtureFail=false;
if(location.pathname==="/contact-conversation-preview"){
 ContactConversationService.read=async()=>({request:{name:"Applicant",email:"applicant@example.com",interest:"Volunteer",message:"I would like to join."},messages:[...conversationFixtureMessages],email_configured:true});
 ContactConversationService.send=async(input)=>{
  if(!conversationFixtureMessages.some(row=>row.id===input.message_id))conversationFixtureMessages.push({id:String(input.message_id),direction:"outbound",subject:String(input.subject),body_html:String(input.body_html),created_at:new Date().toISOString(),delivery_state:"sent",recipient_email:"applicant@example.com"});
  if(conversationFixtureFail){conversationFixtureFail=false;throw Error("Connection interrupted after saving");}
  return {id:String(input.message_id),messages:[...conversationFixtureMessages]};
 };
 ContactConversationService.revoke=async()=>({ok:true});
 ContactConversationService.process=async()=>({ok:true});
}
function ContactConversationPreview(){
 return <main className="mx-auto max-w-4xl p-5"><button onClick={()=>{conversationFixtureFail=true;}}>Simulate interrupted send</button><ContactConversationPanel requestId={conversationRequestId} onClose={()=>{}} onUpdated={()=>{}}/></main>;
}


const managedCreators:PublicCreator[]=[{id:"11111111-1111-1111-1111-111111111111",full_name:"Asha Creator",city:"Seattle",niche:"Food",collaboration_available:true},{id:"22222222-2222-2222-2222-222222222222",full_name:"Ravi Creator",city:"Bellevue",niche:"Culture",collaboration_available:true},{id:"33333333-3333-3333-3333-333333333333",full_name:"Unavailable Creator",collaboration_available:false}];
const managedSite={id:"test-site",code:"sea",slug:"seattle",name:"Seattle Desi TV",shortName:"SDTV",city:"Seattle",stateCode:"WA",timezone:"America/Los_Angeles",status:"active" as const,settings:{},hostname:"localhost",primaryHostname:"seattledesitv.com",source:"fallback" as const};
function ManagedShortlistPreview(){
 const shortlist=useInfluencerShortlist(managedCreators,true);
 return <main><h1>Choose creators</h1>{managedCreators.map(row=><button key={row.id} disabled={!row.collaboration_available} aria-pressed={shortlist.ids.includes(row.id)} onClick={()=>shortlist.toggle(row.id)}>Select {row.full_name}</button>)}<p role="status">{shortlist.ids.length} selected</p><a href={shortlist.href.replace("/influencer-coverage-request","/managed-request-preview")}>Share requirements with SDTV</a></main>;
}
function ManagedRequestPreview(){
 const state=useInfluencerBriefForm();
 return <InfluencerBriefForm values={state.values} profiles={state.profiles} ready={state.ready} saving={state.saving} error={state.error||state.shortlist.error} reference={state.reference} onSet={state.set} onToggle={state.shortlist.toggle} onSubmit={()=>void state.submit()} verification={<button type="button" onClick={()=>state.setToken("test-verification-token")}>Verify test form</button>}/>;
}
let managedDraftReady=false;
if(location.pathname==="/managed-review-preview"){
 InfluencerBriefService.review=async()=>({brief:{request_id:"55555555-aaaa-aaaa-aaaa-555555555555",site_id:"test-site",brief:{...emptyInfluencerBrief(),businessName:"Local Business",goal:"Campaign goal",helpChoose:true},selected_profiles:[{id:managedCreators[0].id,full_name:managedCreators[0].full_name}],communication_id:managedDraftReady?"draft-id":null,created_at:new Date().toISOString()},canInvite:true,profiles:managedCreators.filter(row=>row.collaboration_available).map(row=>({...row,status:"approved",email:"private@example.com",site_id:"test-site",user_id:null,city:row.city||null,bio:null,instagram_url:null,tiktok_url:null,youtube_url:null,website_url:null,photo_url:null,niche:row.niche||null,follower_count:null,public_listing:true,created_at:"2026-12-08T12:00:00Z",updated_at:"2026-12-08T12:00:00Z"})) as InfluencerProfile[],communication:managedDraftReady?{id:"draft-id",state:"draft",subject:"Opportunity",selected_ids:[managedCreators[0].id]}:null,responses:[]});
 InfluencerBriefService.prepare=async()=>{managedDraftReady=true;return {id:"draft-id"};};
}


function InfluencerOrderPreview(){
 const [rows,setRows]=useState([{id:"a",full_name:"Alpha",follower_count:"100K",display_order:10,is_pinned:false},{id:"b",full_name:"Beta",follower_count:"5K",display_order:20,is_pinned:false},{id:"c",full_name:"Unknown",follower_count:"N/A",display_order:30,is_pinned:false}]);
 const [mode,setMode]=useState<InfluencerDirectoryMode>("manual"),[fail,setFail]=useState(false);
 return <main><h1>Directory order</h1><label>Default directory order<select value={mode} onChange={event=>setMode(event.target.value as InfluencerDirectoryMode)}>{influencerDirectoryModes.map(value=><option key={value} value={value}>{directoryModeLabels[value]}</option>)}</select></label><button onClick={()=>setFail(!fail)}>Simulate order save failure</button>{orderInfluencers(rows,mode).map(row=><article key={row.id} aria-label={row.full_name}><h2>{row.full_name}</h2><p>{row.is_pinned?"Pinned":"Not pinned"}</p><InfluencerOrderControls key={row.id+":"+row.display_order+":"+row.is_pinned} id={row.id} pinned={row.is_pinned} order={row.display_order} saving={false} onSave={async input=>{if(fail)throw Error("Order could not be saved.");setRows(current=>current.map(item=>item.id===input.id?{...item,...("is_pinned" in input?{is_pinned:Boolean(input.is_pinned)}:{}),...("display_order" in input?{display_order:Number(input.display_order)}:{})}:item));}}/></article>)}</main>;
}

createRoot(document.getElementById("root")!).render(location.pathname === "/influencer-order-preview" ? <InfluencerOrderPreview/> : location.pathname === "/managed-shortlist-preview" ? <SiteProvider site={managedSite}><ManagedShortlistPreview/></SiteProvider> : location.pathname === "/managed-request-preview" ? <SiteProvider site={managedSite}><ManagedRequestPreview/></SiteProvider> : location.pathname === "/managed-review-preview" ? <InfluencerBriefReview requestId="55555555-aaaa-aaaa-aaaa-555555555555"/> : location.pathname === "/contact-conversation-preview" ? <ContactConversationPreview/> : location.pathname === "/contact-reply-preview" ? <PublicContactConversationPage/> : location.pathname === "/contact-forward-preview" ? <ContactForwardPreview /> : location.pathname === "/influencer-preview" ? <InfluencerPreview /> : location.pathname === "/event-order" ? <EventOrderPreview /> : location.pathname === "/pinning" ? <PinPreview /> : location.pathname === "/attachments" ? <AttachmentPreview /> : location.pathname === "/gallery" ? <GalleryPreview /> : <Preview />);
