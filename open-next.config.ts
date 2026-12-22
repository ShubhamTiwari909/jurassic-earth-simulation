import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Every page is built ahead of time, so the uploaded files are the cache.
// No storage bucket or extra binding is needed.
export default defineCloudflareConfig({
  incrementalCache: staticCache,
  enableCacheInterception: true,
});
