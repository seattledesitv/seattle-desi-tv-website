import type {SupabaseClient} from "@supabase/supabase-js";
import {checked} from "../../influencers/serverContext";
import type {PublicCreator,StoredInfluencerBrief} from "../types";
export async function publicCollaborationCreators(db:SupabaseClient,siteId:string):Promise<PublicCreator[]>{
 const [profiles,users,controls]=await Promise.all([
 db.from("influencer_profiles").select("id,user_id,email,full_name,city,bio,instagram_url,tiktok_url,youtube_url,website_url,photo_url,niche,follower_count,receive_collaborations,email_suppressed").eq("site_id",siteId).eq("status","approved").eq("public_listing",true).order("display_order").order("full_name").order("id").limit(1000),
 db.from("user_profiles").select("user_id,email").eq("public_visibility_disabled",true),
 db.from("public_visibility_controls").select("user_id,email").eq("public_visibility_disabled",true)]);
 const hidden=[...checked(users),...checked(controls)];
 const emails=new Set(hidden.map(row=>String(row.email||"").trim().toLowerCase()).filter(Boolean)),ids=new Set(hidden.map(row=>String(row.user_id||"")).filter(Boolean));
 return checked(profiles).filter(row=>!emails.has(String(row.email||"").trim().toLowerCase())&&!ids.has(String(row.user_id||""))).map(row=>({id:row.id,full_name:row.full_name,city:row.city,bio:row.bio,instagram_url:row.instagram_url,tiktok_url:row.tiktok_url,youtube_url:row.youtube_url,website_url:row.website_url,photo_url:row.photo_url,niche:row.niche,follower_count:row.follower_count,collaboration_available:row.receive_collaborations!==false&&!row.email_suppressed}));
}
export function influencerBriefRepository(db:SupabaseClient,siteId:string){
 return {
  publicCreators:()=>publicCollaborationCreators(db,siteId),
  save:async(values:Record<string,unknown>)=>checked(await db.rpc("submit_influencer_collaboration",{target_site:siteId,...values})),
  get:async(id:string)=>checked(await db.from("influencer_collaboration_briefs").select("request_id,site_id,brief,selected_profiles,communication_id,created_at").eq("site_id",siteId).eq("request_id",id).maybeSingle()) as StoredInfluencerBrief|null,
  claimNotification:async(id:string)=>checked(await db.from("influencer_collaboration_briefs").update({notification_claimed_at:new Date().toISOString()}).eq("site_id",siteId).eq("request_id",id).is("notification_claimed_at",null).select("request_id")),
  profiles:async()=>checked(await db.from("influencer_profiles").select("*").eq("site_id",siteId).eq("status","approved").eq("receive_collaborations",true).eq("email_suppressed",false).order("full_name")),
  prepare:async(values:Record<string,unknown>)=>checked(await db.rpc("prepare_influencer_collaboration",{target_site:siteId,...values})),
  communication:async(id:string)=>checked(await db.from("influencer_communications").select("id,state,subject,selected_ids").eq("site_id",siteId).eq("id",id).single()),
  responses:async(id:string)=>checked(await db.from("influencer_conversations").select("id,profile_id,recipient_name,response_status,response_data,last_message_at").eq("site_id",siteId).eq("communication_id",id).order("last_message_at",{ascending:false})),
 };
}
