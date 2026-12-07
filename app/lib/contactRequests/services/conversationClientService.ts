import {contactConversationApi,publicContactConversationApi} from "../repositories/conversationClientRepository";
import {contactMessage,websiteReply} from "../conversationValidation";
import type {ContactConversation,ContactMessage,ConversationSummary} from "../conversationTypes";
export const ContactConversationService={
 summaries:()=>contactConversationApi<{summaries:ConversationSummary[]}>(),
 read:(id:string)=>contactConversationApi<ContactConversation&{email_configured:boolean}>(undefined,id),
 send:(input:Record<string,unknown>)=>{contactMessage(input);return contactConversationApi<{id:string;messages:ContactMessage[]}>({...input,action:"send"});},
 process:()=>contactConversationApi({action:"process"}),
 retry:(id:string)=>contactConversationApi({action:"retry",message_id:id}),
 revoke:(id:string)=>contactConversationApi({action:"revoke",request_id:id}),
 publicRead:(token:string)=>publicContactConversationApi<ContactConversation>(token,{action:"read"}),
 publicReply:(token:string,input:Record<string,unknown>)=>{websiteReply(input);return publicContactConversationApi<ContactConversation>(token,{...input,action:"reply"});},
};
