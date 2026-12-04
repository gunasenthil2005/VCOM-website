import type { SearchResults } from "@/spectra/types";
import { categories, creators, getCategory, getCreator, videos } from "./data";

/** Simple client-side search over the sample data. Replace with an API call later. */
export function searchAll(query: string, limit = 6): SearchResults {
  const q = query.trim().toLowerCase();
  if (!q) return { categories: [], creators: [], videos: [] };

  const match = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q));

  return {
    categories: categories.filter((c) => match(c.name, c.tagline)).slice(0, limit),
    creators: creators.filter((c) => match(c.name, c.username, c.bio)).slice(0, limit),
    videos: videos
      .filter((v) =>
        match(v.title, getCategory(v.categoryId)?.name ?? "", getCreator(v.creatorId)?.username ?? "")
      )
      .sort((a, b) => b.views - a.views)
      .slice(0, limit * 2),
  };
}

export function hasResults(r: SearchResults): boolean {
  return r.categories.length + r.creators.length + r.videos.length > 0;
}
