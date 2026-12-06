export const profileFields = ["full_name","city","bio","instagram_url","tiktok_url","youtube_url","website_url","photo_url","niche","follower_count"] as const;
export function profileChanges(input: Record<string, unknown>) {
  const result: Record<string, string | boolean> = {};
  for (const field of profileFields) {
    if (!(field in input)) continue;
    let value = String(input[field] || "").trim();
    if (value.length > (field === "bio" ? 5000 : 2000)) throw new Error(`${field.replaceAll("_"," ")} is too long.`);
    if ((field.endsWith("_url")) && value) {
      if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
      const url = new URL(value);
      if (!["https:","http:"].includes(url.protocol) || !url.hostname.includes(".")) throw new Error("Use a valid public web address.");
    }
    result[field] = value;
  }
  if ("full_name" in result && String(result.full_name).length < 2) throw new Error("Display name must contain at least two characters.");
  for (const field of ["public_listing","receive_announcements","receive_collaborations"]) if (field in input) {
    if (typeof input[field] !== "boolean") throw new Error("Contact preferences must be true or false.");
    result[field] = input[field] as boolean;
  }
  return result;
}
