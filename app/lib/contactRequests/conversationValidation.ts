import { communicationHtml,communicationText } from "../influencers/communicationValidation";
import { escapeHandoffHtml,validTeamEmail } from "./forwarding";
export function conversationId(input:unknown){const value=String(input||"");if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value))throw Error("Invalid request or message reference.");return value;}
export function contactMessage(input:Record<string,unknown>){
 const subject=String(input.subject||"").trim(),raw=String(input.body_html||"");
 if(subject.length<3||subject.length>200||/[\r\n]/.test(subject))throw Error("Enter a subject between 3 and 200 characters.");
 if(raw.length>150000)throw Error("This message is too large.");
 const body_html=communicationHtml(raw);
 if(communicationText(body_html).length<2)throw Error("Write a message before sending.");
 return {id:conversationId(input.message_id),request_id:conversationId(input.request_id),subject,body_html};
}
export function websiteReply(input:Record<string,unknown>){
 const text=String(input.message||"").trim();
 if(text.length<2||text.length>5000)throw Error("Write a reply between 2 and 5,000 characters.");
 return {id:conversationId(input.message_id),body_html:"<p>"+escapeHandoffHtml(text).replaceAll("\n","<br>")+"</p>"};
}
export function replyToken(input:unknown){const value=String(input||"");if(!/^[a-f0-9]{64}$/.test(value))throw Error("This reply link is invalid or expired. Please ask the team for a new message.");return value;}
export function contactEmailPayload(input:{hostname:string;siteName:string;recipient:string;subject:string;body_html:string;token:string;from:string;replyTo?:string}){
 if(!validTeamEmail(input.recipient))throw Error("This contact needs a valid email address before you can respond.");
 const origin=new URL("https://"+input.hostname).origin;
 const link=origin+"/contact-conversation#key="+replyToken(input.token);
 const footer='<p>Please use the button below to reply so the team can track this conversation.</p><p><a href="'+link+'" style="display:inline-block;background:#db2777;color:white;padding:14px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Respond on the website</a></p><p>This private link is valid for 30 days. Anyone with it can access this conversation; please do not forward it.</p>';
 return {from:input.from,to:[input.recipient.trim().toLowerCase()],...(input.replyTo?{reply_to:input.replyTo}:{}),subject:input.subject,html:'<div style="max-width:640px;font-family:Arial,sans-serif;line-height:1.6"><p><strong>'+escapeHandoffHtml(input.siteName)+'</strong></p>'+communicationHtml(input.body_html)+footer+"</div>",text:communicationText(input.body_html)+"\n\nRespond on the website: "+link+"\nPrivate reply link valid for 30 days. Use the website to keep replies tracked."};
}
