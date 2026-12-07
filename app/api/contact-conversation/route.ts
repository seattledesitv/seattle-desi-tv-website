import {createClient} from "@supabase/supabase-js";
import {resolveCurrentSite} from "../../lib/sites/siteResolver";
import {contactConversationRepository} from "../../lib/contactRequests/repositories/conversationServerRepository";
import {hashReplyToken} from "../../lib/contactRequests/services/conversationServerService";
import {replyToken,websiteReply} from "../../lib/contactRequests/conversationValidation";
export async function POST(request:Request){
 try{
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_SECRET_KEY,url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  if(!key||!url)return Response.json({error:"Contact messaging is unavailable."},{status:503});
  const token=replyToken((request.headers.get("authorization")||"").replace(/^Bearer /,""));
  const raw=await request.text();if(raw.length>35000)throw Error("Reply is too large.");
  const input=JSON.parse(raw),site=await resolveCurrentSite();if(!site.id)throw Error("This conversation is unavailable.");
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const repository=contactConversationRepository(db,site.id),hash=hashReplyToken(token);
  if(input.action==="reply"){const reply=websiteReply(input);await repository.publicReply(hash,reply.id,reply.body_html);}
  else if(input.action!=="read")throw Error("Choose a valid conversation action.");
  return Response.json(await repository.publicRead(hash),{headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:"This conversation is unavailable."},{status:400,headers:{"Cache-Control":"no-store"}});}
}
