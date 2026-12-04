import {
  Briefcase,
  Camera,
  Clapperboard,
  Cpu,
  Dumbbell,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Laugh,
  Music,
  Plane,
  Shirt,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";
import type { AppNotification, Category, CategoryId, Creator, Video } from "@/spectra/types";
import { seeded } from "./utils";

/* ───────────────────────── Categories ───────────────────────── */

export const categories: Category[] = [
  { id: "technology", name: "Technology", tagline: "Gadgets, AI & builds", icon: Cpu, from: "#6366f1", to: "#22d3ee", growth: 34 },
  { id: "gaming", name: "Gaming", tagline: "Clutches & speedruns", icon: Gamepad2, from: "#9b5cff", to: "#ec4899", growth: 41 },
  { id: "sports", name: "Sports", tagline: "Highlights & drills", icon: Trophy, from: "#f59e0b", to: "#ef4444", growth: 18 },
  { id: "comedy", name: "Comedy", tagline: "Skits that hit home", icon: Laugh, from: "#facc15", to: "#f97316", growth: 27 },
  { id: "education", name: "Education", tagline: "Learn in 60 seconds", icon: GraduationCap, from: "#10b981", to: "#3b82f6", growth: 22 },
  { id: "music", name: "Music", tagline: "Covers, beats & jams", icon: Music, from: "#ec4899", to: "#8b5cf6", growth: 30 },
  { id: "travel", name: "Travel", tagline: "Hidden gems worldwide", icon: Plane, from: "#06b6d4", to: "#3b82f6", growth: 25 },
  { id: "fitness", name: "Fitness", tagline: "Workouts & form tips", icon: Dumbbell, from: "#84cc16", to: "#10b981", growth: 15 },
  { id: "food", name: "Food", tagline: "Recipes & street eats", icon: UtensilsCrossed, from: "#f97316", to: "#e11d48", growth: 29 },
  { id: "movies", name: "Movies", tagline: "Breakdowns & BTS", icon: Clapperboard, from: "#e11d48", to: "#7c3aed", growth: 12 },
  { id: "fashion", name: "Fashion", tagline: "Fits, hauls & styling", icon: Shirt, from: "#f472b6", to: "#c084fc", growth: 20 },
  { id: "science", name: "Science", tagline: "Experiments & wonder", icon: FlaskConical, from: "#22d3ee", to: "#a855f7", growth: 37 },
  { id: "business", name: "Business", tagline: "Startups & money moves", icon: Briefcase, from: "#64748b", to: "#6366f1", growth: 16 },
  { id: "photography", name: "Photography", tagline: "Shots, edits & gear", icon: Camera, from: "#a3a3a3", to: "#9b5cff", growth: 23 },
];

const categoryMap = new Map(categories.map((c) => [c.id, c]));

export function getCategory(id: string): Category | undefined {
  return categoryMap.get(id as CategoryId);
}

export function isCategoryId(id: string): id is CategoryId {
  return categoryMap.has(id as CategoryId);
}

/* ───────────────────────── Creators ───────────────────────── */

const avatar = (n: number) => `https://i.pravatar.cc/150?img=${n}`;

export const creators: Creator[] = [
  { id: "c1", name: "Riya Kapoor", username: "riya.codes", avatar: avatar(5), categoryId: "technology", followers: 1_840_000, bio: "Building tiny gadgets & explaining big tech.", verified: true, isRising: false },
  { id: "c2", name: "Kabir Shah", username: "kabirplays", avatar: avatar(15), categoryId: "gaming", followers: 2_310_000, bio: "Clutch moments only.", verified: true, isRising: false },
  { id: "c3", name: "Meera Iyer", username: "meera.moves", avatar: avatar(9), categoryId: "sports", followers: 612_000, bio: "Former state athlete. Daily drills.", verified: true, isRising: false },
  { id: "c4", name: "Arjun Verma", username: "arjunlols", avatar: avatar(13), categoryId: "comedy", followers: 3_050_000, bio: "Relatable skits, every single day.", verified: true, isRising: false },
  { id: "c5", name: "Dr. Sana Ali", username: "sana.explains", avatar: avatar(20), categoryId: "education", followers: 948_000, bio: "Making hard things simple.", verified: true, isRising: false },
  { id: "c6", name: "Neel Joshi", username: "neelbeats", avatar: avatar(52), categoryId: "music", followers: 1_120_000, bio: "Beats from anything that makes a sound.", verified: true, isRising: false },
  { id: "c7", name: "Tara Fernandes", username: "tara.roams", avatar: avatar(25), categoryId: "travel", followers: 774_000, bio: "47 countries and counting.", verified: true, isRising: false },
  { id: "c8", name: "Vikram Rao", username: "vikram.lifts", avatar: avatar(59), categoryId: "fitness", followers: 529_000, bio: "Home workouts that actually work.", verified: false, isRising: false },
  { id: "c9", name: "Ananya Desai", username: "ananya.cooks", avatar: avatar(44), categoryId: "food", followers: 1_430_000, bio: "Recipes my nani would approve.", verified: true, isRising: false },
  { id: "c10", name: "Rohan Malik", username: "rohan.reels", avatar: avatar(60), categoryId: "movies", followers: 401_000, bio: "Film nerd. Scene-by-scene breakdowns.", verified: false, isRising: false },
  { id: "c11", name: "Ishita Bose", username: "ishita.styles", avatar: avatar(47), categoryId: "fashion", followers: 866_000, bio: "Fits under budget, always.", verified: true, isRising: false },
  { id: "c12", name: "Aditya Nair", username: "adi.science", avatar: avatar(68), categoryId: "science", followers: 690_000, bio: "Explosions, safely. Mostly.", verified: true, isRising: false },
  { id: "c13", name: "Priya Menon", username: "priya.founder", avatar: avatar(32), categoryId: "business", followers: 355_000, bio: "Founder @ a startup you'll hear of soon.", verified: false, isRising: false },
  { id: "c14", name: "Dev Khanna", username: "dev.frames", avatar: avatar(53), categoryId: "photography", followers: 288_000, bio: "Shooting cities at golden hour.", verified: false, isRising: false },
  // Rising creators
  { id: "c15", name: "Zoya Siddiqui", username: "zoya.pixels", avatar: avatar(49), categoryId: "gaming", followers: 48_200, bio: "Cozy games & pixel art.", verified: false, isRising: true },
  { id: "c16", name: "Ishaan Gupta", username: "ishaan.labs", avatar: avatar(51), categoryId: "technology", followers: 31_600, bio: "Teen maker. Robots & Arduino.", verified: false, isRising: true },
  { id: "c17", name: "Naina Pillai", username: "naina.sings", avatar: avatar(38), categoryId: "music", followers: 72_900, bio: "Carnatic meets pop.", verified: false, isRising: true },
  { id: "c18", name: "Kunal Sethi", username: "kunal.eats", avatar: avatar(57), categoryId: "food", followers: 26_400, bio: "₹100 food challenges.", verified: false, isRising: true },
  { id: "c19", name: "Aisha Khan", username: "aisha.fits", avatar: avatar(41), categoryId: "fitness", followers: 54_100, bio: "Yoga for busy people.", verified: false, isRising: true },
  { id: "c20", name: "Samar Das", username: "samar.shoots", avatar: avatar(56), categoryId: "photography", followers: 19_800, bio: "Phone-only photography.", verified: false, isRising: true },
];

const creatorMap = new Map(creators.map((c) => [c.id, c]));

export function getCreator(id: string): Creator | undefined {
  return creatorMap.get(id);
}

/* ───────────────────────── Videos ───────────────────────── */

const TITLES: Record<CategoryId, string[]> = {
  technology: ["I built a robot that folds laundry", "Laptop speed test: real-world edition", "5 AI tools that feel illegal to know", "Desk setup tour: minimal & clean", "Quantum chips explained in 60s", "This ₹999 gadget replaced my mouse", "Coding a game in one minute"],
  gaming: ["Clutch 1v4 to win the final", "Speedrun world record attempt", "Hidden easter eggs you missed", "Building a castle in survival", "Ranked grind: road to Diamond", "Retro handheld collection tour", "Boss fight with zero damage"],
  sports: ["Bicycle kick from 30 yards", "Morning cricket nets session", "Pro tips: the perfect free throw", "Marathon: start to finish line", "Skateboard trick tutorial", "Table tennis rally of the year", "Inside a pro athlete's routine"],
  comedy: ["When mom finds the report card", "Indian weddings be like", "Explaining my job to relatives", "Group projects in a nutshell", "Meetings that could be emails", "POV: you forgot to unmute", "Trying to be productive on Monday"],
  education: ["Learn calculus in 60 seconds", "Why the sky is actually blue", "History's weirdest inventions", "A memory trick that actually works", "How compound interest works", "3 Japanese phrases in a minute", "The math behind black holes"],
  music: ["Beatbox meets tabla", "A beat made from street sounds", "Acoustic cover at sunset", "Piano trick that sounds pro", "Lo-fi session: rainy night", "Guitar riff challenge", "One song in 5 different styles"],
  travel: ["Hidden beaches of Goa", "48 hours in Tokyo", "Sunrise trek in the Himalayas", "Street food tour: Bangkok", "Kerala backwaters by houseboat", "The train ride with the best views", "Budget backpacking hacks"],
  fitness: ["10-minute full body burn", "Perfect push-up form", "Yoga flow for morning energy", "No-equipment home workout", "Pull-up progression guide", "What I eat on a training day", "30-day core challenge"],
  food: ["Butter chicken at home, perfected", "Street-style pani puri", "3-ingredient chocolate mousse", "Crispy dosa: the secret batter", "Japanese fluffy pancakes", "One-pot biryani", "Latte art for beginners"],
  movies: ["Plot twists that broke the internet", "How this one-take scene was shot", "Ranking classic sci-fi worlds", "Behind the VFX magic", "Soundtracks that gave us chills", "Signature shots of great directors", "Movie mistakes you never noticed"],
  fashion: ["One shirt, five outfits", "Streetwear haul under ₹2000", "Thrift flip: denim jacket", "Colour matching made easy", "Sneaker rotation this season", "Ethnic fusion lookbook", "Capsule wardrobe in 60s"],
  science: ["Elephant toothpaste experiment", "A snowflake under the microscope", "Why cats land on their feet", "Making a cloud in a bottle", "Rocket launch in slow motion", "Non-Newtonian fluid fun", "The physics of a perfect throw"],
  business: ["How I started with ₹10,000", "3 habits of top founders", "Pitch deck mistakes to avoid", "Side hustles for students", "Read a balance sheet in a minute", "A negotiation trick that works", "Branding lessons from startups"],
  photography: ["Golden hour portrait tips", "Phone photography hacks", "Long exposure light trails", "Editing a photo in 60s", "Street photography in Mumbai", "Macro shots with a cheap lens", "Composition rules worth breaking"],
};

/** Public sample clips used by the demo player. */
const SAMPLE_CLIPS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
];

export const thumbnailFor = (seed: string, w = 540, h = 960) =>
  `https://picsum.photos/seed/spectra-${seed}/${w}/${h}`;

export const videos: Video[] = categories.flatMap((cat, ci) => {
  const pool = creators.filter((c) => c.categoryId === cat.id);
  return TITLES[cat.id].map((title, vi): Video => {
    const seed = ci * 10 + vi + 1;
    const r = seeded(seed);
    const r2 = seeded(seed + 500);
    const views = Math.round(12_000 + r * r * 4_600_000);
    const id = `${cat.id}-${vi + 1}`;
    const secs = 15 + Math.floor(r2 * 75);
    return {
      id,
      title,
      categoryId: cat.id,
      creatorId: pool[vi % pool.length]!.id,
      thumbnail: thumbnailFor(id),
      src: SAMPLE_CLIPS[seed % SAMPLE_CLIPS.length]!,
      views,
      likes: Math.round(views * (0.06 + r2 * 0.08)),
      comments: Math.round(views * (0.004 + r * 0.006)),
      duration: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`,
      hoursAgo: Math.round(1 + r2 * 300),
      trending: views > 1_400_000,
    };
  });
});

const videoMap = new Map(videos.map((v) => [v.id, v]));

export function getVideo(id: string): Video | undefined {
  return videoMap.get(id);
}

export function videosByCategory(id: CategoryId, sort: "popular" | "latest" = "popular"): Video[] {
  const list = videos.filter((v) => v.categoryId === id);
  return sort === "popular" ? list.sort((a, b) => b.views - a.views) : list.sort((a, b) => a.hoursAgo - b.hoursAgo);
}

export function videosByCreators(ids: string[]): Video[] {
  const set = new Set(ids);
  return videos.filter((v) => set.has(v.creatorId)).sort((a, b) => a.hoursAgo - b.hoursAgo);
}

export function trendingIn(ids: CategoryId[], limit = 4): Video[] {
  const set = new Set(ids);
  return videos
    .filter((v) => set.size === 0 || set.has(v.categoryId))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

export function categoryStats(id: CategoryId) {
  const list = videos.filter((v) => v.categoryId === id);
  return {
    videoCount: list.length,
    totalViews: list.reduce((s, v) => s + v.views, 0),
    creators: creators.filter((c) => c.categoryId === id),
  };
}

/* ───────────────────────── Notifications ───────────────────────── */

export const notifications: AppNotification[] = [
  { id: "n1", creatorId: "c2", type: "upload", text: "posted a new video in Gaming", hoursAgo: 0.5, videoId: "gaming-1" },
  { id: "n2", creatorId: "c4", type: "follow", text: "started following you", hoursAgo: 2 },
  { id: "n3", creatorId: "c9", type: "like", text: "liked your comment on “One-pot biryani”", hoursAgo: 5, videoId: "food-6" },
  { id: "n4", creatorId: "c1", type: "upload", text: "posted a new video in Technology", hoursAgo: 9, videoId: "technology-1" },
  { id: "n5", creatorId: "c17", type: "comment", text: "replied: “Thank you so much! 🎶”", hoursAgo: 20, videoId: "music-3" },
  { id: "n6", creatorId: "c7", type: "upload", text: "posted a new video in Travel", hoursAgo: 30, videoId: "travel-2" },
  { id: "n7", creatorId: "c12", type: "follow", text: "started following you", hoursAgo: 52 },
];
