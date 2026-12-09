"use client";
import Script from "next/script";
import {useEffect,useRef} from "react";
type TurnstileApi={render:(node:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};
const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY||"";
export default function BriefHumanVerification({onChange}:{onChange:(token:string)=>void}){
 const container=useRef<HTMLDivElement>(null);
 useEffect(()=>{let widget:string|undefined;
 const timer=setInterval(()=>{const api=(window as unknown as {turnstile?:TurnstileApi}).turnstile;if(!siteKey||!api||!container.current||widget)return;widget=api.render(container.current,{sitekey:siteKey,callback:onChange,"expired-callback":()=>onChange(""),"error-callback":()=>onChange("")});clearInterval(timer);},200);
 return()=>{clearInterval(timer);const api=(window as unknown as {turnstile?:TurnstileApi}).turnstile;if(widget&&api)api.remove(widget);};
 },[onChange]);
 return <div className="my-4"><Script id="managed-brief-turnstile" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive"/><div ref={container}/>{!siteKey&&<p className="text-sm text-amber-900">Human verification is temporarily unavailable. Please contact the SDTV team.</p>}</div>;
}
