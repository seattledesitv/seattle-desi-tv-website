import {conversationId} from "../contactRequests/conversationValidation";
import {escapeHandoffHtml,validTeamEmail} from "../contactRequests/forwarding";
import type {InfluencerBriefInput,PublicCreator} from "./types";
export const MAX_CREATOR_SHORTLIST=10;
export function shortlistIds(input:unknown){if(!Array.isArray(input))return [];const ids=[...new Set(input.map(conversationId))];if(ids.length>MAX_CREATOR_SHORTLIST)throw Error("Choose up to 10 influencers.");return ids;}
export function validateInfluencerBrief(input:Record<string,unknown>):InfluencerBriefInput{
 const text=(key:string,max:number,min=0)=>{const value=String(input[key]||"").trim();if(value.length<min||value.length>max)throw Error("Please check "+key.replace(/([A-Z])/g," $1").toLowerCase()+".");return value;};
 const email=text("email",254).toLowerCase();if(!validTeamEmail(email))throw Error("Enter a valid email address.");
 const selected_ids=shortlistIds(input.selected_ids),helpChoose=input.helpChoose===true;
 if(!selected_ids.length&&!helpChoose)throw Error("Select an influencer or choose Help me choose.");
 const website=text("website",1000);if(website&&!/^https?:\/\//i.test(website))throw Error("Use a website or social link beginning with https://.");
 return {request_id:conversationId(input.request_id),businessName:text("businessName",200,2),contactName:text("contactName",150,2),email,phone:text("phone",50),website,goal:text("goal",5000,10),preferredDate:text("preferredDate",300,2),budget:text("budget",300,2),location:text("location",300,2),deliverables:text("deliverables",3000,5),audience:text("audience",1000),notes:text("notes",5000),selected_ids,helpChoose};
}
export function selectedCreators(ids:string[],profiles:PublicCreator[]){const selected=ids.map(id=>profiles.find(row=>row.id===id&&row.collaboration_available));if(selected.some(row=>!row))throw Error("One or more selected influencers are no longer available for collaboration requests. Update your selection.");return selected as PublicCreator[];}
export function briefContactMessage(brief:InfluencerBriefInput,names:string[]){
 return ["Business: "+brief.businessName,"Website/Social: "+(brief.website||"—"),"Preferred influencers: "+(names.join(", ")||"SDTV recommendation"),"Help choosing: "+(brief.helpChoose?"Yes":"No"),"Timing: "+brief.preferredDate,"Location: "+brief.location,"Budget range: "+brief.budget,"Deliverables: "+brief.deliverables,"Audience: "+(brief.audience||"—"),"","Campaign goal:",brief.goal,"","Additional notes:",brief.notes||"—"].join("\n");
}
export function invitationFromBrief(brief:InfluencerBriefInput){
 const paragraph=(label:string,value:string)=>"<p><strong>"+label+":</strong> "+escapeHandoffHtml(value).replaceAll("\n","<br>")+"</p>";
 return {subject:("Collaboration opportunity — "+brief.businessName).slice(0,200),kind:"collaboration" as const,body_html:"<p>Hello,</p><p>SDTV is reviewing a potential collaboration and would like to check your interest and availability.</p>"+paragraph("Business",brief.businessName)+paragraph("Campaign goal",brief.goal)+paragraph("Timing",brief.preferredDate)+paragraph("Location",brief.location)+paragraph("Requested deliverables",brief.deliverables)+paragraph("Budget range",brief.budget)+(brief.audience?paragraph("Audience",brief.audience):"")+"<p>Please respond through your SDTV communications page: interested, declined, or needs details. This is an availability inquiry, not a confirmed booking. Please coordinate through SDTV.</p>",details:{team:"SDTV collaborations",event_date:brief.preferredDate,location:brief.location,deliverables:brief.deliverables,compensation:brief.budget}};
}
