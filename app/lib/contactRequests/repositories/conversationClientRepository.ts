import {getSupabaseBrowserClient} from "../../supabaseBrowser";
export async function contactConversationApi<T>(input?:Record<string,unknown>,requestId?:string):Promise<T>{
 const {data}=await getSupabaseBrowserClient().auth.getSession();if(!data.session)throw Error("Please sign in to view contact conversations.");
 const response=await fetch("/api/studio/contact-requests/conversation"+(requestId?"?request_id="+encodeURIComponent(requestId):""),{method:input?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+data.session.access_token,...(input?{"Content-Type":"application/json"}:{})},body:input?JSON.stringify(input):undefined});
 const result=await response.json();if(!response.ok)throw Error(result.error||"The conversation could not be loaded.");return result;
}
export async function publicContactConversationApi<T>(token:string,input:Record<string,unknown>):Promise<T>{
 const response=await fetch("/api/contact-conversation",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(input)});
 const result=await response.json();if(!response.ok)throw Error(result.error||"The conversation could not be loaded.");return result;
}
