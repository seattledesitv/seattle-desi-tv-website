import { onboardingCompletionRepository } from "../../../../lib/contactRequests/repositories/onboardingCompletionRepository";
import { syncOnboardingCompletion } from "../../../../lib/contactRequests/services/onboardingCompletionService";
import { contactHandoffContext, contactHandoffFailure } from "../../../../lib/contactRequests/server";
import { validTeamEmail } from "../../../../lib/contactRequests/forwarding";
import { prepareContactHandoff, sendContactHandoff } from "../../../../lib/contactRequests/services/contactForwardService";
export async function GET(request:Request) {
  try {
    const {context,dependencies}=await contactHandoffContext(request);
    const team=await dependencies.loadTeam(context.siteId);
    return Response.json({team:team.filter(member=>validTeamEmail(member.email)),email_configured:Boolean(process.env.RESEND_API_KEY)});
  } catch(error) { return contactHandoffFailure(error); }
}
export async function POST(request:Request) {
  try {
    const {context,dependencies,db}=await contactHandoffContext(request);
    const input=await request.json();
    if(input.action==="sync_completion") return Response.json(await syncOnboardingCompletion(onboardingCompletionRepository(db,context.siteId)));
    if(input.action==="preview") return Response.json(await prepareContactHandoff(context,input,dependencies));
    if(input.action==="send") {
      if(!process.env.RESEND_API_KEY) return Response.json({error:"Email sending is not configured."},{status:503});
      return Response.json(await sendContactHandoff(context,input,dependencies));
    }
    return Response.json({error:"Choose preview or send."},{status:400});
  } catch(error) { return contactHandoffFailure(error); }
}
