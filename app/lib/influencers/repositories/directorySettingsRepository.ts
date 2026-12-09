import type {SupabaseClient} from "@supabase/supabase-js";
import {checked} from "../serverContext";
import {directoryMode,type InfluencerDirectoryMode} from "../directoryOrder";
export async function readInfluencerDirectoryMode(db:SupabaseClient,siteId:string):Promise<InfluencerDirectoryMode>{
 const row=checked(await db.from("influencer_directory_settings").select("sort_mode").eq("site_id",siteId).maybeSingle());
 return row?directoryMode(row.sort_mode):"manual";
}
export async function saveInfluencerDirectoryMode(db:SupabaseClient,siteId:string,actor:string,mode:unknown){
 const value=directoryMode(mode);
 checked(await db.from("influencer_directory_settings").upsert({site_id:siteId,sort_mode:value,updated_by:actor,updated_at:new Date().toISOString()},{onConflict:"site_id"}));
 return value;
}
