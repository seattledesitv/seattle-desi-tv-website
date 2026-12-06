import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublicDirectoryResource } from "../types";

type PageInput = { limit: number; offset: number; siteId?: string | null };

const selections: Record<PublicDirectoryResource, string> = {
  events:
    "id,title,date,local_start_time,local_end_time,event_timezone,location,description,image,image_urls,ticket_url,created_at",
  businesses:
    "id,name,address,website,category,discount,offer,image,image_urls,created_at,is_premium,premium_rank,premium_starts_at,premium_ends_at,premium_label",
  organizations:
    "id,name,organization_type,category,location,website,description,created_at,image",
  groups:
    "id,name,platform,category,language,location,description,group_url,created_at",
  influencers:
    "id,user_id,email,full_name,city,bio,instagram_url,tiktok_url,youtube_url,website_url,photo_url,niche,follower_count,display_order,created_at",
  classifieds:
    "id,title,description,category,location,image_urls,price_cents,price_type,item_condition,requested_placement,starts_at,expires_at,created_at",
  "press-releases":
    "id,title,summary,body,organization_name,location,release_date,image_urls,documents,source_url,published_at,created_at",
};

export async function listApproved(
  db: SupabaseClient,
  resource: PublicDirectoryResource,
  page: PageInput,
) {
  const table =
    resource === "businesses"
      ? "local_businesses"
      : resource === "organizations"
        ? "community_organizations"
        : resource === "groups"
          ? "community_groups"
          : resource === "influencers"
            ? "influencer_profiles"
            : resource === "classifieds"
              ? "classified_ads"
              : resource === "press-releases"
                ? "press_releases"
                : "events";

  let query = db
    .from(table)
    .select(selections[resource], { count: "exact" })
    .eq("status", resource === "classifieds" ? "active" : "approved");
  if (
    [
      "events",
      "businesses",
      "organizations",
      "groups",
      "influencers",
      "classifieds",
      "press-releases",
    ].includes(resource) &&
    page.siteId
  )
    query = query.eq("site_id", page.siteId);
  if (resource === "organizations" || resource === "groups")
    query = query.eq("approved", true);
  if (resource === "events") query = query.eq("visibility", "public");
  if (resource === "influencers") query = query.eq("public_listing", true);
  if (resource === "classifieds")
    query = query
      .lte("starts_at", new Date().toISOString())
      .gt("expires_at", new Date().toISOString());
  if (resource === "press-releases")
    query = query.lte("published_at", new Date().toISOString());
  if (resource === "influencers") query = query.order("display_order", { ascending: true });
  query =
    resource === "events"
      ? query.order("date", { ascending: true })
      : resource === "classifieds"
        ? query.order("created_at", { ascending: false })
        : resource === "press-releases"
          ? query.order("release_date", { ascending: false })
          : query.order(
              resource === "influencers"
                ? "full_name"
                : resource === "businesses"
                  ? "name"
                  : "created_at",
              {
                ascending:
                  resource !== "organizations" && resource !== "groups",
              },
            );

  if (resource === "influencers") query = query.order("id", { ascending: true });
  const { data, error, count } = await query.range(
    page.offset,
    page.offset + page.limit - 1,
  );
  if (error) throw error;
  return {
    rows: (data || []) as unknown as Record<string, unknown>[],
    count: count || 0,
  };
}

export async function listHiddenIdentities(db: SupabaseClient) {
  const [profiles, controls] = await Promise.all([
    db
      .from("user_profiles")
      .select("user_id,email")
      .eq("public_visibility_disabled", true),
    db
      .from("public_visibility_controls")
      .select("user_id,email")
      .eq("public_visibility_disabled", true),
  ]);
  const rows = [
    ...(profiles.error ? [] : profiles.data || []),
    ...(controls.error ? [] : controls.data || []),
  ];
  return {
    userIds: new Set(
      rows.map((row) => String(row.user_id || "")).filter(Boolean),
    ),
    emails: new Set(
      rows.map((row) => String(row.email || "").toLowerCase()).filter(Boolean),
    ),
  };
}
