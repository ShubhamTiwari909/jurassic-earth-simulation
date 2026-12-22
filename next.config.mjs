export default {
  devIndicators: false,
  // Cloudflare serves a folder of files. Other hosts run Next.js itself.
  output: process.env.STATIC_EXPORT ? "export" : undefined,
};
