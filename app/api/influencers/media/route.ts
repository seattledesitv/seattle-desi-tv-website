import { randomUUID } from "node:crypto";
import { influencerContext, apiError, checked, InfluencerError } from "../../../lib/influencers/serverContext";
import { conversation } from "../../../lib/influencers/repositories/communicationServerRepository";
import { listProfiles } from "../../../lib/influencers/repositories/profileServerRepository";
export async function POST(request:Request) {
 try {
  const ctx=await influencerContext(request), form=await request.formData(),file=form.get("file"),kind=String(form.get("kind")||"photo");
  if(!(file instanceof File)||file.size===0||file.size>3*1024*1024) throw new InfluencerError("Choose a file up to 3 MB.");
  const imageTypes:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"};
  if(kind!=="attachment") {
   if(kind==="image"&&!ctx.isSuper) throw new InfluencerError("Super admin access is required.",403);
   if(!imageTypes[file.type]||file.size>3*1024*1024) throw new InfluencerError("Choose a JPG, PNG, WebP or GIF up to 3 MB.");
   const path=`influencers/${ctx.site.id}/${ctx.user.id}/${randomUUID()}.${imageTypes[file.type]}`;
   checked(await ctx.db.storage.from("event-posters").upload(path,file,{contentType:file.type,upsert:false}));
   return Response.json({url:ctx.db.storage.from("event-posters").getPublicUrl(path).data.publicUrl});
  }
  const threadId=String(form.get("conversation_id")||"")||null;
  if(threadId) await conversation(ctx,threadId); else if(!ctx.isSuper) throw new InfluencerError("Choose a conversation first.",403);
  if(![...Object.keys(imageTypes),"application/pdf","text/plain"].includes(file.type)) throw new InfluencerError("Attach a PDF, text file, or image.");
  const id=randomUUID(),filename=file.name.replace(/[\r\n/\\]/g,"-").slice(0,180),path=`${ctx.site.id}/${id}/${filename}`;
  checked(await ctx.db.storage.from("influencer-private").upload(path,file,{contentType:file.type,upsert:false}));
  const asset=checked(await ctx.db.from("influencer_communication_assets").insert({id,site_id:ctx.site.id,created_by:ctx.user.id,conversation_id:threadId,storage_path:path,filename,content_type:file.type}).select("id,filename").single());
  return Response.json({asset});
 } catch(e) { return apiError(e); }
}
export async function GET(request:Request) {
 try {
  const ctx=await influencerContext(request),id=new URL(request.url).searchParams.get("id");
  const asset=checked(await ctx.db.from("influencer_communication_assets").select("*").eq("site_id",ctx.site.id).eq("id",id).single());
  if(!ctx.isSuper) {
   if(!asset.conversation_id) {
    // Campaign attachments are shared only with recipients of a message containing this asset.
    const profiles=await listProfiles({...ctx,isAdmin:false});
    if(!profiles.length) throw new InfluencerError("Attachment access denied.",403);
    const threads=checked(await ctx.db.from("influencer_conversations").select("id").eq("site_id",ctx.site.id).in("profile_id",profiles.map(p=>p.id)));
    const messages=threads.length?checked(await ctx.db.from("influencer_messages").select("id").eq("site_id",ctx.site.id).in("conversation_id",threads.map(t=>t.id)).contains("attachment_ids",[asset.id]).neq("direction","note").limit(1)):[];
    if(!messages.length) throw new InfluencerError("Attachment access denied.",403);
   } else {
    await conversation(ctx,asset.conversation_id);
    const visible=checked(await ctx.db.from("influencer_messages").select("id").eq("conversation_id",asset.conversation_id).contains("attachment_ids",[asset.id]).neq("direction","note").limit(1));
    if(!visible.length&&asset.created_by!==ctx.user.id) throw new InfluencerError("Attachment access denied.",403);
   }
  }
  const data=checked(await ctx.db.storage.from("influencer-private").createSignedUrl(asset.storage_path,300,{download:asset.filename}));
  return Response.json({url:data.signedUrl});
 } catch(e) { return apiError(e); }
}
