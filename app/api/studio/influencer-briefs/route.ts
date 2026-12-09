import {contactHandoffContext,contactHandoffFailure} from "../../../lib/contactRequests/server";
import {influencerContext,checked,apiError} from "../../../lib/influencers/serverContext";
import {conversationId} from "../../../lib/contactRequests/conversationValidation";
import {influencerBriefRepository} from "../../../lib/influencerBriefs/repositories/briefServerRepository";
import {prepareInfluencerInvitation} from "../../../lib/influencerBriefs/services/briefServerService";
export async function GET(request:Request){
 try{
  const {db,context}=await contactHandoffContext(request),id=conversationId(new URL(request.url).searchParams.get("request"));
  const repository=influencerBriefRepository(db,context.siteId),brief=await repository.get(id);
  const admin=checked(await db.from("admins").select("role").eq("user_id",context.actorId).maybeSingle()),canInvite=admin?.role==="super_admin";
  return Response.json({brief,canInvite,profiles:brief&&canInvite?await repository.profiles():[],communication:brief?.communication_id?await repository.communication(brief.communication_id):null,responses:brief?.communication_id&&canInvite?await repository.responses(brief.communication_id):[]},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return contactHandoffFailure(error);}
}
export async function POST(request:Request){
 try{
  const ctx=await influencerContext(request,"super"),id=conversationId(new URL(request.url).searchParams.get("request"));
  const input=await request.json();return Response.json(await prepareInfluencerInvitation(influencerBriefRepository(ctx.db,ctx.site.id),id,ctx.user.id,input.selected_ids));
 }catch(error){return apiError(error);}
}
