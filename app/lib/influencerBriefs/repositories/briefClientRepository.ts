import {getSupabaseBrowserClient} from "../../supabaseBrowser";
export async function influencerBriefPublicApi<T>(input?:unknown):Promise<T>{
 const response=await fetch("/api/influencer-coverage-request",{method:input?"POST":"GET",cache:"no-store",headers:input?{"Content-Type":"application/json"}:{},body:input?JSON.stringify(input):undefined});
 const result=await response.json();if(!response.ok)throw Error(result.error||"Could not process this collaboration request.");return result;
}
export async function influencerBriefAdminApi<T>(requestId:string,input?:Record<string,unknown>):Promise<T>{
 const {data}=await getSupabaseBrowserClient().auth.getSession();if(!data.session)throw Error("Sign in to review this request.");
 const response=await fetch("/api/studio/influencer-briefs?request="+encodeURIComponent(requestId),{method:input?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+data.session.access_token,...(input?{"Content-Type":"application/json"}:{})},body:input?JSON.stringify(input):undefined});
 const result=await response.json();if(!response.ok)throw Error(result.error||"Could not load this collaboration brief.");return result;
}
