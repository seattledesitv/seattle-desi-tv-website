import type {DigestContactActivity,DigestContactActivityItem} from "./types";
const escape=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]||char));
export const contactActivityCount=(activity?:DigestContactActivity)=>(activity?.requests.length||0)+(activity?.replies.length||0);
export function contactActivityHtml(activity:DigestContactActivity|undefined,studioUrl:string){
 if(!activity)return "";
 const contactUrl=studioUrl.replace(/\/$/,"")+"/contact-requests";
 function section(title:string,rows:DigestContactActivityItem[],empty:string){
  return '<section style="margin-top:24px"><h2>'+escape(title)+' ('+rows.length+')</h2>'+(rows.length?rows.map(row=>'<div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin:10px 0"><p><strong>'+escape(row.name)+'</strong> · '+escape(row.interest)+'</p><p>'+escape(row.email)+(row.phone?' · '+escape(row.phone):"")+'</p><p>Status: '+escape(row.status.replaceAll("_"," "))+' · '+escape(new Date(row.createdAt).toLocaleString("en-US",{timeZone:"America/Los_Angeles"}))+'</p><p style="white-space:pre-wrap">'+escape(row.message)+(row.message.length>=1000?"…":"")+'</p><a href="'+escape(contactUrl+"?request="+encodeURIComponent(row.requestId))+'">Open request &amp; conversation in Studio →</a></div>').join(""):'<p>'+escape(empty)+'</p>')+'</section>';
 }
 return activity.errors.map(error=>'<p style="padding:12px;background:#fff7ed;color:#9a3412">'+escape(error)+'</p>').join("")+section("New contact requests",activity.requests,"No new website contact requests in this reporting period.")+section("New contact replies",activity.replies,"No new website conversation replies in this reporting period.")+'<p style="font-size:12px;color:#64748b">Contact activity covers website requests and website conversation replies. Direct email inbox messages are not monitored.</p>';
}
