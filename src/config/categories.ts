/**
 * Default categories (seeded into MongoDB by scripts/seed-categories.ts).
 * `icon` is a lucide-react icon name; `hue` drives the card's 3D tint.
 */
export const DEFAULT_CATEGORIES = [
  { slug: "pets-animals", name: "Pet Care and Animals", icon: "PawPrint", hue: 28, description: "Care tips, adoption stories and the animals we love." },
  { slug: "health", name: "Medical and Health Information", icon: "HeartPulse", hue: 350, sensitive: true, description: "Questions, experiences and evidence — not a substitute for a doctor." },
  { slug: "technology", name: "Technology", icon: "Cpu", hue: 230, description: "Gadgets, software and where tech is heading." },
  { slug: "ai", name: "Artificial Intelligence", icon: "Sparkles", hue: 262, description: "Models, tools, research and how people actually use AI." },
  { slug: "programming", name: "Programming", icon: "Code2", hue: 205, description: "Languages, debugging, careers in code and side projects." },
  { slug: "education", name: "Education", icon: "GraduationCap", hue: 190, description: "Study help, exams, teaching and lifelong learning." },
  { slug: "careers", name: "Career and Jobs", icon: "Briefcase", hue: 40, description: "Job hunting, interviews, workplaces and growth." },
  { slug: "science", name: "Science", icon: "Atom", hue: 170, description: "Space, biology, physics and the joy of finding out." },
  { slug: "entertainment", name: "Entertainment", icon: "Popcorn", hue: 330, description: "Creators, pop culture, comedy and what's buzzing." },
  { slug: "movies-tv", name: "Movies and Television", icon: "Clapperboard", hue: 300, description: "Reviews, recommendations and spoiler-tagged theories." },
  { slug: "gaming", name: "Gaming", icon: "Gamepad2", hue: 280, description: "Clips, guides, esports and finding people to play with." },
  { slug: "sports", name: "Sports", icon: "Trophy", hue: 15, description: "Match talk, highlights and grassroots sport." },
  { slug: "fitness", name: "Fitness", icon: "Dumbbell", hue: 145, description: "Training, routines, recovery and staying consistent." },
  { slug: "food", name: "Food and Cooking", icon: "ChefHat", hue: 35, description: "Recipes, regional food and kitchen experiments." },
  { slug: "travel", name: "Travel", icon: "Plane", hue: 195, description: "Trips, routes, budget tips and places worth the detour." },
  { slug: "photography", name: "Photography", icon: "Camera", hue: 215, description: "Shots, gear, editing and feedback on your work." },
  { slug: "art-design", name: "Art and Design", icon: "Palette", hue: 315, description: "Illustration, UI, craft and works in progress." },
  { slug: "music", name: "Music", icon: "Music", hue: 255, description: "Artists, covers, production and what you're listening to." },
  { slug: "finance", name: "Finance", icon: "Wallet", hue: 120, description: "Budgeting, saving and money questions. Not financial advice." },
  { slug: "business", name: "Business and Entrepreneurship", icon: "Rocket", hue: 20, description: "Starting up, side hustles and running a business." },
  { slug: "lifestyle", name: "Lifestyle", icon: "Sun", hue: 48, description: "Home, style, routines and everyday life." },
  { slug: "news", name: "News and Current Affairs", icon: "Newspaper", hue: 210, description: "What's happening and civil discussion about it." },
  { slug: "personal-development", name: "Personal Development", icon: "Sprout", hue: 135, description: "Habits, goals, mindset and learning from setbacks." },
  { slug: "general", name: "General Discussions", icon: "MessagesSquare", hue: 245, description: "Anything that doesn't fit elsewhere." },
] as const;
