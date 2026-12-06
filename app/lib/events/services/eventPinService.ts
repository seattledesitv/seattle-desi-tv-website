import * as repository from "../repositories/eventPinRepository";
export async function setEventPinned(id: string, siteId: string | null, pinned: boolean) {
  if (!siteId) throw new Error("The active site could not be resolved.");
  if (!id) throw new Error("An event is required.");
  if (typeof pinned !== "boolean") throw new Error("A pin value is required.");
  return repository.setEventPinned(id, siteId, pinned);
}
