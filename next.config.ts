import type { NextConfig } from "next";

// Hosts may name these without NEXT_PUBLIC_. Copying them here, before the build reads them,
// makes either spelling work.
for (const name of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) {
  const value = process.env[`NEXT_PUBLIC_${name}`] || process.env[name];
  if (value) process.env[`NEXT_PUBLIC_${name}`] = value;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/images/**", supabaseUrl)]
      : [],
  },
};

export default nextConfig;
