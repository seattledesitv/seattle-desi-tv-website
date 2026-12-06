import type { InfluencerProfile } from "./types";
import type { CommunicationKind } from "./communicationValidation";
export type Draft={id?:string;subject:string;body_html:string;kind:CommunicationKind;selected_ids:string[];attachment_ids:string[];details:Record<string,string>;deadline:string|null};
export type Conversation={id:string;communication_id:string;profile_id:string;recipient_name:string;subject:string;kind:string;details?:Record<string,string>;deadline?:string;response_status:string;response_data:Record<string,string|number>;acknowledged_at?:string;read_at?:string;last_message_at:string};
export type Message={id:string;conversation_id:string;direction:string;body_html:string;attachment_ids:string[];created_at:string;source:string};
export type Delivery={id:string;message_id:string;state:string;error_message?:string;created_at:string;influencer_messages?:{conversation_id:string}};
export type CommunicationWorkspace={isSuper:boolean;profiles:InfluencerProfile[];conversations:Conversation[];drafts:Draft[];deliveries:Delivery[];emailConfigured:boolean;replyCaptureConfigured:boolean};
export const blankDraft=():Draft=>({subject:"",body_html:"",kind:"announcement",selected_ids:[],attachment_ids:[],details:{},deadline:null});
