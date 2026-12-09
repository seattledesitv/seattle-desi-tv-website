import { InfluencerError, ownsProfile, type InfluencerContext } from "../serverContext";
import * as repository from "../repositories/profileServerRepository";
import { profileChanges } from "../profileValidation";
export { listProfiles } from "../repositories/profileServerRepository";
export async function editProfile(ctx: InfluencerContext, input: Record<string, unknown>) {
  const id = typeof input.id === "string" ? input.id : null;
  const existing = id ? await repository.findProfile(ctx,id) : null;
  if (existing && !ctx.isAdmin && !ownsProfile(existing,ctx.user)) throw new InfluencerError("You can edit only your own influencer profile.",403);
  const changes: Record<string,unknown> = profileChanges(input);
  if(input.is_pinned!==undefined){
    if(typeof input.is_pinned!=="boolean")throw new InfluencerError("Pin must be true or false.");
    if(!ctx.isAdmin&&input.is_pinned!==(existing?.is_pinned??false))throw new InfluencerError("Only administrators can pin influencers.",403);
    if(ctx.isAdmin)changes.is_pinned=input.is_pinned;
  }
  if (!id) {
    if (!changes.full_name) throw new InfluencerError("Display name is required.");
    changes.user_id = ctx.isAdmin ? null : ctx.user.id;
    changes.email = ctx.isAdmin ? String(input.email || "").trim().toLowerCase() : ctx.user.email;
    if (!/^\S+@\S+\.\S+$/.test(String(changes.email))) throw new InfluencerError("A valid email is required.");
    changes.status = "pending";
  }
  if (ctx.isAdmin) {
    if (input.email !== undefined) {
      const email = String(input.email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new InfluencerError("A valid email is required.");
      if (existing?.user_id && email !== existing.email) throw new InfluencerError("A claimed profile's email must be changed through its account.");
      changes.email=email;
    }
    if (input.status !== undefined) {
      if (!["pending","approved","hidden","rejected"].includes(String(input.status))) throw new InfluencerError("Invalid profile status.");
      changes.status=input.status;
      if (input.status === "approved") { changes.approved_by=ctx.user.email; changes.approved_at=new Date().toISOString(); }
    }
    if (input.display_order !== undefined) {
      if (!Number.isInteger(input.display_order) || Number(input.display_order)<0 || Number(input.display_order)>100000) throw new InfluencerError("Directory order must be between 0 and 100000.");
      changes.display_order=input.display_order;
    }
  }
  return repository.saveProfile(ctx,id,changes);
}
