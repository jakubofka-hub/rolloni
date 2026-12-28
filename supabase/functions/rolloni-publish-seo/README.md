# rolloni-publish-seo
Deploy `index.ts` in Supabase Edge Functions as `rolloni-publish-seo`.
The function uses the existing server-side fine-grained GitHub token (secret names:
ROLLONI_GITHUB_TOKEN, GITHUB_TOKEN or GITHUB_PAT) with Contents read/write for
jakubofka-hub/rolloni. Do not expose it in browser or public repository.
It verifies the user JWT against Supabase Auth and checks rolloni_admins on every
request. The browser sends no catalog, only a request to render the existing
published public catalog. If the gateway rejects current user JWTs because of
its legacy JWT setting, use the function's explicit auth verification; never
disable the in-code Auth and allowlist check.
The function creates a non-force Git commit on gh-pages with only changed pages
and removes previously manifested pages for hidden/deleted products.
Use Admin → Publication → Update SEO pages to retry without changing catalog.
When seo-core.js changes, regenerate and redeploy this file with the same core.
