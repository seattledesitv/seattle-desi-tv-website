import type {Metadata} from "next";
export const metadata:Metadata={title:"Private conversation",robots:{index:false,follow:false},referrer:"no-referrer"};
export default function ConversationLayout({children}:{children:React.ReactNode}){return children;}
