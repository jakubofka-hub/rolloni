# Automatic catalog translations (Google Cloud Translation Basic)

1. Create a dedicated Google Cloud project, enable billing and **Cloud Translation API** (Basic v2).
2. In Google Cloud > APIs & Services > Credentials, create an API key restricted to **Cloud Translation API**. Do not use the key in browser code, GitHub or chat. Configure usage quotas/alerts in Google Cloud; the app has an additional shared 450,000-character monthly cap and cannot account for requests outside this integration.
3. In the existing Rolloni Supabase project, SQL Editor > New query, run [translation-setup.sql](translation-setup.sql). This creates only two private translation tables and a service-role-only quota reservation RPC; it does not replace the catalog.
4. Supabase Edge Functions > Secrets: add `GOOGLE_TRANSLATION_API_KEY` with the Google key as value.
5. Create a new Edge Function named **rolloni-translate**, using the entire contents of [index.ts](functions/rolloni-translate/index.ts). The function verifies the user session and membership in the existing `rolloni_admins` table; never add service keys to the frontend. Deploy it.
6. Reload the admin with Ctrl+F5, open **Переводы**. Default: automatic source language detection and automatic filling of missing translations at publication. Optionally select the language of the source texts for the current batch. Existing/manual translations remain intact.
7. Click **Перевести недостающее** to fill the existing catalog. Review translations, especially ingredients/allergens, then publish. At publication, newly generated translations land in the draft and require a second publication click after review. If the function or key is not configured, the admin may explicitly publish without auto-translation.
8. Optionally redeploy the updated existing `rolloni-publish-seo` function from the repository to have generated pages reference the latest versioned frontend assets. Do not replace its existing secrets.

Google documentation: https://cloud.google.com/translate/pricing and https://docs.cloud.google.com/translate/docs/reference/rest/v2/translate
Supabase Dashboard guide: https://supabase.com/docs/guides/functions/quickstart-dashboard
