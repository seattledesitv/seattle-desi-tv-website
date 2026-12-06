import { getSupabaseBrowserClient } from "../../supabaseBrowser";
export async function influencerApi<T>(path:string,input?:unknown):Promise<T> {
 const {data}=await getSupabaseBrowserClient().auth.getSession();
 if(!data.session) throw Error("Please sign in to manage your influencer profile and communications.");
 const multipart=input instanceof FormData;
 const response=await fetch(`/api/influencers/${path}`,{method:input===undefined?"GET":"POST",headers:{Authorization:`Bearer ${data.session.access_token}`,...(!multipart&&input!==undefined?{"Content-Type":"application/json"}:{})},body:input===undefined?undefined:multipart?input:JSON.stringify(input)});
 const result=await response.json(); if(!response.ok) throw Error(result.error||"The operation could not be completed."); return result;
}
