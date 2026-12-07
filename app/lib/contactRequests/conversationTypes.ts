export type ContactMessage={id:string;direction:"inbound"|"outbound";subject:string;body_html:string;created_at:string;delivery_state?:string;error_message?:string|null;recipient_email?:string|null;sent_at?:string|null;first_attempt_at?:string|null};
export type ContactConversation={request:{name?:string|null;email?:string|null;interest?:string|null;message?:string|null};messages:ContactMessage[];awaiting_team?:boolean;expires_at?:string};
export type ConversationSummary={request_id:string;awaiting_team:boolean;updated_at:string};
