import sanitizeHtml from "sanitize-html";
export const communicationKinds = ["announcement","collaboration","rate_request","policy"] as const;
export type CommunicationKind = typeof communicationKinds[number];
export function communicationHtml(value: unknown) {
  return sanitizeHtml(String(value || ""), {
    allowedTags:["p","br","strong","b","em","i","u","s","h2","h3","ul","ol","li","blockquote","a","img"],
    allowedAttributes:{a:["href","target","rel"],img:["src","alt","width"],ol:["start"]},
    allowedSchemes:["https","http","mailto"],allowedSchemesByTag:{img:["https"]},allowProtocolRelative:false,
    transformTags:{a:(_tag,attrs)=>({tagName:"a",attribs:{...attrs,target:"_blank",rel:"noopener noreferrer"}}),img:(_tag,attrs)=>({tagName:"img",attribs:{src:attrs.src||"",alt:attrs.alt||"",width:"600"}})},
  });
}
export function communicationText(value: unknown) { return sanitizeHtml(communicationHtml(value).replace(/<br\s*\/?>|<\/(?:p|h[23]|li)>/gi,"\n"),{allowedTags:[],allowedAttributes:{}}).trim(); }
export function validateCommunication(input: Record<string,unknown>) {
  const subject=String(input.subject||"").trim(), raw=String(input.body_html||"");
  if(subject.length<3||subject.length>200||/[\r\n]/.test(subject)) throw Error("Use a subject between 3 and 200 characters.");
  if(raw.length>150000) throw Error("Message is too large.");
  const body_html=communicationHtml(raw);
  if(communicationText(body_html).length<5) throw Error("Add at least five characters of message text.");
  if(!communicationKinds.includes(input.kind as CommunicationKind)) throw Error("Choose a communication type.");
  const ids=Array.isArray(input.selected_ids)?[...new Set(input.selected_ids.map(String))]:[];
  const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if(ids.length>1000||ids.some(id=>!uuid.test(id))) throw Error("Choose up to 1000 valid influencer profiles.");
  const attachment_ids=Array.isArray(input.attachment_ids)?[...new Set(input.attachment_ids.map(String))]:[];
  if(attachment_ids.length>5||attachment_ids.some(id=>!uuid.test(id))) throw Error("Attach up to five files.");
  const details:Record<string,string>={};
  for(const field of ["team","event_date","location","deliverables","compensation","policy_version"]) {
    const value=String((input.details as Record<string,unknown>)?.[field]||"").trim();
    if(value.length>3000) throw Error("Request details are too long."); details[field]=value;
  }
  if(input.kind==="policy"&&!details.policy_version) throw Error("Add a policy version so acknowledgements can be tracked.");
  const deadline=input.deadline?new Date(String(input.deadline)).toISOString():null;
  return {subject,body_html,kind:input.kind as CommunicationKind,selected_ids:ids,attachment_ids,details,deadline};
}
export function validateResponse(kind:string,input:Record<string,unknown>) {
  const status=String(input.response_status||"replied");
  const allowed=kind==="collaboration"?["replied","interested","declined","needs_details"]:kind==="rate_request"?["replied","rate_submitted","declined","needs_details"]:kind==="policy"?["replied","acknowledged"]:["replied"];
  if(!allowed.includes(status)) throw Error("Choose a valid response for this message.");
  const data:Record<string,string|number>={};
  if(status==="rate_submitted") {
    const amount=Number(input.amount); const currency=String(input.currency||"USD").toUpperCase();
    if(!Number.isFinite(amount)||amount<0||amount>1000000||!/^\d+(\.\d{1,2})?$/.test(String(input.amount))) throw Error("Enter a valid amount with up to two decimal places.");
    if(!/^[A-Z]{3}$/.test(currency)) throw Error("Enter a three-letter currency code.");
    data.amount=amount; data.currency=currency; data.deliverables=String(input.deliverables||"").trim().slice(0,3000);
    if(!data.deliverables) throw Error("Describe what the quoted rate includes.");
  }
  return {status,data};
}
