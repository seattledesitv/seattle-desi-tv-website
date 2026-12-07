"use client";
import ContactRequestForwardForm from "./ContactRequestForwardForm";
import { useContactRequestForwarding } from "../../hooks/useContactRequestForwarding";
import type { ContactRequest } from "../../lib/contactRequests/types";
import type { HandoffResult } from "../../lib/contactRequests/services/contactForwardClientService";
export default function ContactRequestForwardPanel({requests,onClose,onSent}:{requests:ContactRequest[];onClose:()=>void;onSent:(result:HandoffResult)=>void}) {
  const data=useContactRequestForwarding(requests.map(row=>row.id),onSent);
  return <ContactRequestForwardForm requests={requests} team={data.team} loading={data.loading} configured={data.configured}
    busy={data.busy} error={data.error} recipientIds={data.recipientIds} subject={data.subject} note={data.note} preview={data.preview}
    onRecipients={data.setRecipients} onSubject={data.setSubject} onNote={data.setNote} onPreview={()=>void data.prepare()} onSend={()=>void data.send()}
    onBack={data.back} onClose={onClose} onReload={()=>void data.loadTeam()}/>;
}
