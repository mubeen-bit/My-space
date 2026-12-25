const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL; // no protocol

/** Public origin of the site. A value without https:// fails the build instead of going live. */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (vercelHost ? `https://${vercelHost}` : "http://localhost:3000"),
);
