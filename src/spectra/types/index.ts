import type { LucideIcon } from "lucide-react";

export type CategoryId =
  | "technology"
  | "gaming"
  | "sports"
  | "comedy"
  | "education"
  | "music"
  | "travel"
  | "fitness"
  | "food"
  | "movies"
  | "fashion"
  | "science"
  | "business"
  | "photography";

export interface Category {
  id: CategoryId;
  name: string;
  tagline: string;
  icon: LucideIcon;
  /** Gradient start colour (hex) used for illustrations, chips and banners */
  from: string;
  /** Gradient end colour (hex) */
  to: string;
  /** Week-over-week growth (%) shown on Explore */
  growth: number;
}

export interface Creator {
  id: string;
  name: string;
  username: string;
  avatar: string;
  categoryId: CategoryId;
  followers: number;
  bio: string;
  verified: boolean;
  /** Shown in "New & upcoming creators" */
  isRising: boolean;
}

export interface Video {
  id: string;
  title: string;
  categoryId: CategoryId;
  creatorId: string;
  thumbnail: string;
  src: string;
  views: number;
  likes: number;
  comments: number;
  /** Display duration, e.g. "0:48" */
  duration: string;
  /** Hours since upload */
  hoursAgo: number;
  trending: boolean;
}

export interface AppNotification {
  id: string;
  creatorId: string;
  type: "like" | "follow" | "comment" | "upload";
  text: string;
  hoursAgo: number;
  videoId?: string;
}

export interface SearchResults {
  categories: Category[];
  creators: Creator[];
  videos: Video[];
}
