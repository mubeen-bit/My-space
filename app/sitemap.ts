import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/posts";
import { siteUrl } from "@/lib/site";

// No lastModified: a post's eventDate is when it happened, not when the page changed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["/", "/portfolio", "/blog"];
  for (let page = 1, hasMore = true; hasMore; page++) {
    const result = await getPosts({ page, withBody: true });
    // Same rule as the blog: a body of only blank lines has no page.
    paths.push(...result.posts.filter((p) => p.body.trim()).map((p) => `/blog/${p.slug}`));
    hasMore = result.hasMore;
  }
  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
