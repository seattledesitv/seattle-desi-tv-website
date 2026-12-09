export const influencerDirectoryModes=["manual","followers_desc","followers_asc","name","newest"] as const;
export type InfluencerDirectoryMode=typeof influencerDirectoryModes[number];
export const directoryModeLabels:Record<InfluencerDirectoryMode,string>={manual:"Manual order",followers_desc:"Followers: highest first",followers_asc:"Followers: lowest first",name:"Name: A–Z",newest:"Newest profiles"};
export function directoryMode(input:unknown):InfluencerDirectoryMode{if(!influencerDirectoryModes.includes(input as InfluencerDirectoryMode))throw Error("Choose a valid directory order.");return input as InfluencerDirectoryMode;}
export function followerCount(value?:string|null):number|null{
 const clean=String(value||"").trim().replaceAll(",","").replace(/\s*(followers?|subscribers?)$/i,"").trim();
 const match=clean.match(/^(\d+(?:\.\d+)?)\s*([kmb])?\+?$/i);if(!match)return null;
 const suffix=match[2]?.toLowerCase();const result=Number(match[1])*(suffix==="k"?1000:suffix==="m"?1000000:suffix==="b"?1000000000:1);
 return Number.isFinite(result)&&result>=0?result:null;
}
type OrderedCreator={id:string;full_name:string;is_pinned?:boolean;display_order?:number;follower_count?:string|null;created_at?:string};
export function orderInfluencers<T extends OrderedCreator>(rows:T[],mode:InfluencerDirectoryMode="manual"):T[]{
 const tie=(a:T,b:T)=>a.full_name.localeCompare(b.full_name)||a.id.localeCompare(b.id);
 const manual=(a:T,b:T)=>(a.display_order??1000)-(b.display_order??1000)||tie(a,b);
 return [...rows].sort((a,b)=>{
  if(Boolean(a.is_pinned)!==Boolean(b.is_pinned))return a.is_pinned?-1:1;
  if(a.is_pinned&&b.is_pinned)return manual(a,b);
  if(mode==="manual")return manual(a,b);
  if(mode==="name")return tie(a,b);
  if(mode==="newest"){const at=Date.parse(a.created_at||"")||0,bt=Date.parse(b.created_at||"")||0;return bt-at||manual(a,b);}
  const af=followerCount(a.follower_count),bf=followerCount(b.follower_count);
  if(af===null||bf===null)return af===bf?manual(a,b):af===null?1:-1;
  return (mode==="followers_desc"?bf-af:af-bf)||manual(a,b);
 });
}
