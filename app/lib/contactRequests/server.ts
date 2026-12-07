import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isAdminRole, resolveUserRole } from "../roles";
import { resolveCurrentSite } from "../sites/siteResolver";
import * as repository from "./repositories/contactForwardRepository";
export class ContactHandoffError extends Error { constructor(message: string, public status: number) { super(message); } }
export async function contactHandoffContext(request: Request) {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new ContactHandoffError("Authentication is not configured.",503);
  const authorization=request.headers.get("authorization")||"";
  if (!authorization.startsWith("Bearer ")) throw new ContactHandoffError("Sign in to forward contact requests.",401);
  const auth=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser();
  if(error||!data.user) throw new ContactHandoffError("Sign in to forward contact requests.",401);
  if(!isAdminRole(await resolveUserRole(auth,data.user))) throw new ContactHandoffError("Administrator access is required.",403);
  const site=await resolveCurrentSite();
  if(!site.id) throw new ContactHandoffError("The current site could not be resolved.",503);
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY;
  const db=service?createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}}):auth;
  return {
    db,
    context:{siteId:site.id,siteName:site.name,siteShortName:site.shortName,hostname:site.primaryHostname,timezone:site.timezone,actorId:data.user.id,actorEmail:data.user.email||""},
    dependencies:{loadTeam:(siteId:string)=>repository.loadHandoffTeam(db,siteId),loadRequests:(siteId:string,ids:string[])=>repository.loadHandoffRequests(db,siteId,ids),deliver:repository.deliverHandoffEmail},
  };
}
export function contactHandoffFailure(cause:unknown) {
  return Response.json({error:cause instanceof Error?cause.message:"The onboarding handoff failed."},{status:cause instanceof ContactHandoffError?cause.status:400});
}
