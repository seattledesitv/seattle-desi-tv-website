import { contactForwardApi } from "../repositories/contactForwardClientRepository";
import { validateHandoff } from "../forwarding";
import type { HandoffInput, HandoffPreview, OnboardingRecipient } from "../types";
export type HandoffResult={email_id:string;request_count:number;recipient_count:number};
export const ContactForwardClientService={
  syncCompletion:()=>contactForwardApi<{updated_count:number}>({action:"sync_completion"}),
  team:()=>contactForwardApi<{team:OnboardingRecipient[];email_configured:boolean}>(),
  preview:(input:HandoffInput)=>{validateHandoff(input);return contactForwardApi<HandoffPreview>({...input,action:"preview"});},
  send:(input:HandoffInput,preview:HandoffPreview)=>contactForwardApi<HandoffResult>({...input,action:"send",fingerprint:preview.fingerprint,prepared_at:preview.prepared_at}),
};
