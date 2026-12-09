# Influencer directory ordering

Open Studio → Influencer Directory. The Default public directory order selector saves a market-specific default immediately: Manual order, Followers highest first, Followers lowest first, Name A–Z, or Newest profiles. Existing manual order is the initial default.

Each profile has Pin to top / Unpin influencer and a quick Manual position field with Save position. Lower numbers appear earlier. The existing full profile editor also supports manual order and the pin checkbox. Pinned creators always appear before unpinned creators; their manual positions determine the order among pins in every sort mode. Names and IDs break ties. Pinning never overrides approval, public visibility or creator collaboration preferences.

Automatic follower sorting reads stored profile counts, supporting numbers, commas, K/M/B and optional follower/subscriber suffixes. Missing or invalid counts appear last in either direction. Counts are not fetched from Instagram or other social networks. Newest uses profile creation date. Updating stored counts changes the order the next time the directory is loaded. Visitors can choose a temporary local sort or return to SDTV recommended order, which follows the saved default.

Administrators control pins, manual positions and market defaults. Profile owners retain their existing editing permissions but cannot change pins. The existing database profile guard protects direct pin writes; the settings table is service-only and the API authorizes administrators and derives the current market on the server.

Run supabase/migrations/20261208150000_influencer_directory_pinning.sql before release. It adds the pin flag, an ordering index and a service-only market settings table. No existing profile order is reset. The public API exposes only safe ordering metadata and still excludes private emails/user IDs. Public profile queries paginate before sorting so automatic modes consider all eligible profiles.

CI covers count parsing, all sort modes, pins in every mode, deterministic ties, nonmutating sorts, direct owner/admin pin permissions, private settings and per-market defaults. Browser tests cover position changes, pin/unpin and failed saves. No email or external social integration is involved.
