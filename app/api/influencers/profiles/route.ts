import { influencerContext, apiError } from "../../../lib/influencers/serverContext";
import { listProfiles, editProfile } from "../../../lib/influencers/services/profileServerService";
export async function GET(request: Request) { try { const ctx=await influencerContext(request); const own=new URL(request.url).searchParams.get("own")==="1"; const rows=await listProfiles(own?{...ctx,isAdmin:false}:ctx); return Response.json({profiles:rows,isSuper:ctx.isSuper,isAdmin:ctx.isAdmin}); } catch(e) { return apiError(e); } }
export async function POST(request: Request) { try { const ctx=await influencerContext(request); return Response.json({profile:await editProfile(ctx,await request.json())}); } catch(e) { return apiError(e); } }
