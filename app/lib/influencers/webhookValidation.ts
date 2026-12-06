import { createHmac,timingSafeEqual } from "node:crypto";
export function verifyInfluencerWebhook(payload:string,headers:Headers,secret:string,now=Date.now()) {
 const id=headers.get("svix-id"),stamp=headers.get("svix-timestamp"),signatures=headers.get("svix-signature");
 if(!id||!stamp||!signatures||!/^\d+$/.test(stamp)||Math.abs(now/1000-Number(stamp))>300||!secret.startsWith("whsec_")) throw Error("Invalid webhook signature.");
 if(Buffer.from(secret.slice(6),"base64").length<16) throw Error("Invalid webhook secret.");
 const expected=createHmac("sha256",Buffer.from(secret.slice(6),"base64")).update(`${id}.${stamp}.${payload}`).digest();
 const valid=signatures.split(" ").some(value=>{const [version,encoded]=value.split(",");const actual=Buffer.from(encoded||"","base64");return version==="v1"&&actual.length===expected.length&&timingSafeEqual(expected,actual);});
 if(!valid) throw Error("Invalid webhook signature.");
 return JSON.parse(payload);
}
export function deliveryState(current:string,event:string) {
 if(event==="email.complained")return "complained";
 if(current==="complained")return current;
 if(event==="email.bounced")return "bounced";
 if(current==="bounced")return current;
 if(event==="email.delivered")return "delivered";
 if(current==="delivered")return current;
 if(event==="email.failed")return "failed";
 return current;
}
