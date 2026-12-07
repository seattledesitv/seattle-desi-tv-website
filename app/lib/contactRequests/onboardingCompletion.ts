import type { ContactRequest } from "./types";

export const OPEN_ONBOARDING_STATUSES = ["new", "reviewing", "shared_with_onboarding_team", "responded"];
type Approval = { email?: string | null; status?: string | null; approved_role?: string | null; requested_role?: string | null; created_at?: string | null };
const clean = (value?: string | null) => String(value || "").trim().toLowerCase();
const teamInterests = new Set(["volunteer", "internship", "intern", "rj / radio host", "vj / anchor", "rj", "vj", "radio host", "anchor"]);
const teamRoles = new Set(["team_member", "crew_member", "crew", "pm_admin", "super_admin", "admin"]);
export function completedOnboardingIds(requests: ContactRequest[], approvals: Approval[]) {
  // The newest role request wins: a later pending/rejected request must not inherit an old approval.
  const latest = new Map<string, Approval>();
  for (const row of approvals) {
    const email = clean(row.email);
    if (!email || !email.includes("@")) continue;
    const previous = latest.get(email);
    const time = Date.parse(row.created_at || "") || 0;
    const previousTime = Date.parse(previous?.created_at || "") || 0;
    if (!previous || time > previousTime || (time === previousTime && clean(row.status) !== "approved")) latest.set(email, row);
  }
  return requests.filter(row => {
    const status = clean(row.status) || "new";
    if (!OPEN_ONBOARDING_STATUSES.includes(status)) return false;
    if (status !== "shared_with_onboarding_team" && !teamInterests.has(clean(row.interest))) return false;
    const approval = latest.get(clean(row.email));
    return approval && clean(approval.status) === "approved" && teamRoles.has(clean(approval.approved_role || approval.requested_role));
  }).map(row => row.id);
}
