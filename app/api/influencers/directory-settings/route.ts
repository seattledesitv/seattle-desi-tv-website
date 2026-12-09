import {influencerContext,apiError} from "../../../lib/influencers/serverContext";
import {readInfluencerDirectoryMode,saveInfluencerDirectoryMode} from "../../../lib/influencers/repositories/directorySettingsRepository";
export async function GET(request:Request){try{const ctx=await influencerContext(request,"admin");return Response.json({mode:await readInfluencerDirectoryMode(ctx.db,ctx.site.id)},{headers:{"Cache-Control":"no-store"}});}catch(error){return apiError(error);}}
export async function POST(request:Request){try{const ctx=await influencerContext(request,"admin"),input=await request.json();return Response.json({mode:await saveInfluencerDirectoryMode(ctx.db,ctx.site.id,ctx.user.id,input.mode)});}catch(error){return apiError(error);}}
