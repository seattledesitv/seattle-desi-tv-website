import { completedOnboardingIds } from "../onboardingCompletion";
import type { onboardingCompletionRepository } from "../repositories/onboardingCompletionRepository";
export async function syncOnboardingCompletion(repository: ReturnType<typeof onboardingCompletionRepository>) {
  const requests = await repository.requests();
  if (!requests.length) return { updated_count: 0 };
  const approvals = await repository.approvals();
  const ids = completedOnboardingIds(requests, approvals);
  return { updated_count: ids.length ? await repository.complete(ids) : 0 };
}
