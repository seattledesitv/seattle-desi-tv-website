import { getSupabaseBrowserClient } from "../../supabaseBrowser";
export async function contactForwardApi<T>(input?: unknown): Promise<T> {
  const {data}=await getSupabaseBrowserClient().auth.getSession();
  if (!data.session) throw Error("Please sign in to forward contact requests.");
  const response=await fetch("/api/studio/contact-requests/forward",{
    method:input===undefined?"GET":"POST",
    headers:{Authorization:"Bearer "+data.session.access_token,...(input===undefined?{}:{"Content-Type":"application/json"})},
    body:input===undefined?undefined:JSON.stringify(input),
  });
  const result=await response.json().catch(()=>({error:"The email handoff could not be confirmed. Retry without changing the preview."}));
  if(!response.ok)throw Error(result.error||"The contact-request handoff failed.");
  return result;
}
