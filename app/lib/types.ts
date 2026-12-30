export type MinecraftLink = {
  player: string;
  linkedAt: string | null;
};

export type AuthUser = {
  id: string;
  discordId: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
  isSponsor: boolean;
  createdAt: string;
  description: string;
  linked: boolean;
  minecraft: MinecraftLink | null;
};

export type GoalMetric = "minutes" | "days" | "streak";

export type ActivityGoal = {
  id: string;
  name: string;
  metric: GoalMetric;
  target: number;
  earned: boolean;
};

export type ActivitySummary = {
  player: string;
  uuid: string;
  server: string;
  online: boolean;
  minutes: number;
  playtimeSeconds: number;
  days: number;
  streak: number;
  currentStreak: number;
  blocksMined: number;
  blocksPlaced: number;
  deaths: number;
  playerKills: number;
  mobKills: number;
  distanceMeters: number;
  advancements: number;
  goals: ActivityGoal[];
};

export type LeaderboardRow = {
  rank: number;
  player: string;
  minutes: number;
  days: number;
  streak: number;
};

export type Leaderboard = {
  minutes: LeaderboardRow[];
  days: LeaderboardRow[];
  streak: LeaderboardRow[];
};

export type BankCardKind =
  | "diamond"
  | "emerald"
  | "gold"
  | "netherite"
  | "creeper"
  | "snow"
  | "amethyst"
  | "redstone"
  | "lapis"
  | "copper"
  | "quartz"
  | "echo";

export type BankCard = {
  id: string;
  kind: BankCardKind;
  number: string;
  balance: number;
  createdAt: string;
  isMain: boolean;
};

export type BankParty = { number: string; nickname: string };

export type BankOperation = {
  id: string;
  at: string;
  fromId: BankCardKind;
  toId: BankCardKind;
  amount: number;
  from?: BankParty;
  to?: BankParty;
};

export type BankState = {
  cards: BankCard[];
  operations: BankOperation[];
};

export type BankRecipient =
  | { status: "found"; nickname: string; kind: BankCardKind }
  | { status: "own" }
  | { status: "unknown" };

export type WardrobeSlot = "hat" | "pet" | "accessory" | "wings" | "trail";
export type Outfit = Partial<Record<WardrobeSlot, string>>;

export type WardrobeItem = {
  id: string;
  slot: WardrobeSlot;
  name: string;
  description: string;
  rarity: string;
};

export type WardrobePreset = { name: string; outfit: Outfit };
export type WardrobeHistoryEntry = { at: string; outfit: Outfit };

export type WardrobeState = {
  items: WardrobeItem[];
  revision: number;
  owned: string[];
  equipped: Outfit;
  favorites: string[];
  presets: WardrobePreset[];
  history: WardrobeHistoryEntry[];
};

export type PunishmentInfo = {
  name: string;
  uuid: string;
  reason: string;
  moderator: string;
  created: number;
  expires: number;
  permanent: boolean;
  server: string;
};

export type WarningInfo = {
  id: number;
  name: string;
  uuid: string;
  reason: string;
  moderator: string;
  created: number;
  expires: number;
  server: string;
};

export type PunishmentsState = {
  player: string;
  banned: boolean;
  ban: PunishmentInfo | null;
  muted: boolean;
  mute: PunishmentInfo | null;
  warnings: WarningInfo[];
};

export type ShopItem = {
  id: number;
  group_id: number | null;
  category_id: number | null;
  category_name: string | null;
  name: string;
  description: string;
  price: number;
  old_price?: number;
  discount?: number;
  promotion?: string;
  image: string | null;
  cosmetics: string[];
};

export type PromoResult = {
  total: number;
  savings: number;
  percent: number;
  count: number;
  combined: boolean;
};

export type WikiSummary = {
  id: string;
  revision: number;
  published: boolean;
  title: string;
  category: string;
  summary: string;
};

export type StaffRoleKey =
  "administration" | "moderators" | "developers" | "helpers";

export type StaffMember = {
  id: string;
  revision: number;
  published: boolean;
  role: StaffRoleKey;
  name: string;
  position: string;
  description: string;
};

export type PublicPlayerStats = {
  online: boolean;
  server: string;
  minutes: number;
  days: number;
  bestStreak: number;
  currentStreak: number;
  blocksMined: number;
  blocksPlaced: number;
  deaths: number;
  playerKills: number;
  mobKills: number;
  distanceMeters: number;
  advancements: number;
};

export type PublicPlayer = {
  player: string;
  achievements: ActivityGoal[];
  createdAt: string;
  isSponsor: boolean;
  stats: PublicPlayerStats | null;
};

export type VerifyState = {
  linked: boolean;
  minecraft: MinecraftLink | null;
};

export type OnlinePlayer = {
  nickname: string;
  skin: string;
};

export type ServerOnline = {
  count: number;
  max: number;
  players: OnlinePlayer[];
  servers: { name: string; count: number }[];
};
