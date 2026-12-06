const threadIdPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export function influencerReturnPath(search:string) {
 const next=new URLSearchParams(search).get("next");
 if(!next||!next.startsWith("/")||next.startsWith("//")||next.includes(String.fromCharCode(92)))return null;
 try {
  const url=new URL(next,"https://return.invalid");
  if(url.origin!=="https://return.invalid")return null;
  if(url.pathname==="/my-influencer-profile")return url.pathname;
  if(url.pathname!=="/my-influencer-communications")return null;
  const thread=url.searchParams.get("thread");
  return thread&&threadIdPattern.test(thread)?`${url.pathname}?thread=${thread}`:url.pathname;
 } catch {return null;}
}
export function influencerLoginLink(path:string) {return `/login?next=${encodeURIComponent(path)}`;}
export function influencerEmailLinks(hostname:string,thread?:string) {
 const origin=new URL(`https://${hostname}`).origin;
 const response=`${origin}/my-influencer-communications${thread&&threadIdPattern.test(thread)?`?thread=${thread}`:""}`;
 const profile=`${origin}/my-influencer-profile`;
 return {response,profile,html:`<p>Please respond on the website so your answer stays with this conversation.</p><p><a href="${response}" style="display:inline-block;background:#db2777;color:#ffffff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Respond on the website</a></p><p><a href="${profile}">Update my profile &amp; contact preferences</a></p>`};
}