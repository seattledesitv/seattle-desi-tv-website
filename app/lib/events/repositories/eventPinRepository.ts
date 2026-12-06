import { getSupabaseBrowserClient } from "../../supabaseBrowser";
export async function setEventPinned(id: string, siteId: string, pinned: boolean) {
  const { error } = await getSupabaseBrowserClient().rpc("set_event_pinned", {
    event_id: id, target_site_id: siteId, pin_value: pinned,
  });
  if (error) throw error;
}
