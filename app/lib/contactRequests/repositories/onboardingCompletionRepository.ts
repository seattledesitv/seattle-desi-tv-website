import type { SupabaseClient } from "@supabase/supabase-js";
import { OPEN_ONBOARDING_STATUSES } from "../onboardingCompletion";

export function onboardingCompletionRepository(db: SupabaseClient, siteId: string) {
  return {
    async requests() {
      const rows = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await db.from("contact_requests").select("id,email,interest,status").eq("site_id", siteId).in("status", OPEN_ONBOARDING_STATUSES).order("id").range(offset, offset + 999);
        if (error) throw Error("Could not check contact requests for completed onboarding.");
        rows.push(...(data || []));
        if (!data || data.length < 1000) return rows;
      }
    },
    async approvals() {
      const rows = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await db.from("user_role_requests").select("email,status,approved_role,requested_role,created_at").eq("site_id", siteId).order("id").range(offset, offset + 999);
        if (error) throw Error("Could not verify team approvals. You can still mark onboarding completed manually.");
        rows.push(...(data || []));
        if (!data || data.length < 1000) return rows;
      }
    },
    async complete(ids: string[]) {
      let count = 0;
      for (let offset = 0; offset < ids.length; offset += 200) {
        const { data, error } = await db.from("contact_requests").update({status:"onboarding_completed",updated_at:new Date().toISOString()}).eq("site_id", siteId).in("id",ids.slice(offset,offset+200)).in("status",OPEN_ONBOARDING_STATUSES).select("id");
        if (error) throw Error("Could not save automatic onboarding completion. Refresh to retry.");
        count += data?.length || 0;
      }
      return count;
    },
  };
}
