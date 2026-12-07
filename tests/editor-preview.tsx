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

createRoot(document.getElementById("root")!).render(location.pathname === "/contact-conversation-preview" ? <ContactConversationPreview/> : location.pathname === "/contact-reply-preview" ? <PublicContactConversationPage/> : location.pathname === "/contact-forward-preview" ? <ContactForwardPreview /> : location.pathname === "/influencer-preview" ? <InfluencerPreview /> : location.pathname === "/event-order" ? <EventOrderPreview /> : location.pathname === "/pinning" ? <PinPreview /> : location.pathname === "/attachments" ? <AttachmentPreview /> : location.pathname === "/gallery" ? <GalleryPreview /> : <Preview />);
