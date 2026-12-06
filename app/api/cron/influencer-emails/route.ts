import { serverDatabase,checked } from "../../../lib/influencers/serverContext";
import { processInfluencerOutbox } from "../../../lib/influencers/services/communicationServerService";
export const maxDuration=60;
export async function GET(request:Request){
 if(!process.env.CRON_SECRET||request.headers.get("authorization")!==`Bearer ${process.env.CRON_SECRET}`)return Response.json({error:"Unauthorized"},{status:401});
 try {
  const db=serverDatabase();
  const pending=checked(await db.from("influencer_email_outbox").select("site_id").in("state",["queued","sending"]).limit(1000));
  let processed=0;
  for(const siteId of [...new Set(pending.map(row=>row.site_id))].slice(0,5)){
   const domain=checked(await db.from("site_domains").select("hostname").eq("site_id",siteId).eq("is_primary",true).limit(1).single());
   const result=await processInfluencerOutbox({db,site:{id:siteId,primaryHostname:domain.hostname} as Parameters<typeof processInfluencerOutbox>[0]["site"]},5);processed+=result.processed;
  }
  return Response.json({processed});
 } catch {return Response.json({error:"Influencer queue processing failed."},{status:500});}
}
