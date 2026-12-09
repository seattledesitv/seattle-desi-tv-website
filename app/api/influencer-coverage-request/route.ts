import {Resend} from "resend";
import {serverDatabase} from "../../lib/influencers/serverContext";
import {resolveCurrentSite} from "../../lib/sites/siteResolver";
import {influencerBriefRepository} from "../../lib/influencerBriefs/repositories/briefServerRepository";
import {submitInfluencerBrief} from "../../lib/influencerBriefs/services/briefServerService";
import {validateInfluencerBrief,briefContactMessage} from "../../lib/influencerBriefs/validation";
import {escapeHandoffHtml} from "../../lib/contactRequests/forwarding";
export async function GET(){
 try{const site=await resolveCurrentSite();if(!site.id)throw Error();return Response.json({profiles:await influencerBriefRepository(serverDatabase(),site.id).publicCreators()},{headers:{"Cache-Control":"no-store"}});}
 catch{return Response.json({error:"The influencer directory is temporarily unavailable. Please try again."},{status:503});}
}
export async function POST(request:Request){
 try{
  const raw=await request.text();if(raw.length>30000)throw Error("This request is too large.");
  const input=JSON.parse(raw);if(String(input.website_check||""))throw Error("Please refresh the form and try again.");
  const values=validateInfluencerBrief(input);
  const secret=process.env.TURNSTILE_SECRET_KEY;
  if(!secret)return Response.json({success:false,error:"Request verification is temporarily unavailable. Please contact the SDTV team."},{status:503});
  if(!input.captchaToken)throw Error("Please complete the human verification.");
  const verification=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({secret,response:String(input.captchaToken)}),signal:AbortSignal.timeout(10000)});
  const verified=await verification.json();if(!verified.success)throw Error("Human verification expired or failed. Please try again.");
  const site=await resolveCurrentSite();if(!site.id)throw Error("The current market could not be resolved.");
  const repository=influencerBriefRepository(serverDatabase(),site.id),saved=await submitInfluencerBrief(repository,values);
  // Best-effort notifications are attempted once; the durable request is always available in Studio and the daily digest.
  if(process.env.RESEND_API_KEY&&(await repository.claimNotification(saved.id)).length){
   try{
    const stored=await repository.get(saved.id);if(!stored)throw Error();
    const resend=new Resend(process.env.RESEND_API_KEY),from=process.env.CONTACT_EMAIL_FROM||process.env.RESEND_FROM_EMAIL||"Seattle Desi TV <updates@seattledesitv.com>";
    const message=briefContactMessage(stored.brief,stored.selected_profiles.map(row=>row.full_name));
    const link="https://"+site.primaryHostname+"/studio/contact-requests?request="+saved.id;
    await Promise.all([
     resend.emails.send({from,to:process.env.CONTACT_EMAIL_TO||String(site.settings.contact_email||"seattledesitv@gmail.com"),replyTo:stored.brief.email,subject:("New collaboration request: "+stored.brief.businessName).replace(/[\r\n]/g," "),html:"<h2>New SDTV collaboration request</h2><p>"+escapeHandoffHtml(message).replaceAll("\n","<br>")+'</p><p><a href="'+link+'">Review request in Studio</a></p>'},{idempotencyKey:"collaboration-admin-"+saved.id}),
     resend.emails.send({from,to:stored.brief.email,subject:"We received your SDTV collaboration request",html:"<h2>Thank you, "+escapeHandoffHtml(stored.brief.contactName)+"</h2><p>SDTV received your requirements for "+escapeHandoffHtml(stored.brief.businessName)+". Our team will review the brief and coordinate next steps.</p><p>Selecting influencers does not confirm their availability or a booking. We have not sent your request directly to creators.</p><p>Reference: "+saved.id+"</p>"},{idempotencyKey:"collaboration-receipt-"+saved.id}),
    ]);
   }catch{ /* Saving the brief must not fail when a notification provider is unavailable. */ }
  }
  return Response.json({success:true,reference:saved.id});
 }catch(error){return Response.json({success:false,error:error instanceof Error?error.message:"Your request could not be saved. Please try again."},{status:400});}
}
