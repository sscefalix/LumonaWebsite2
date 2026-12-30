export type UserRow = {
  id: string;
  discord_id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
  is_sponsor: number;
  created_at: string;
};

export type SponsorSubscriptionRow = {
  user_id: string;
  expires_at: number;
};

export type ProfileBioRow = {
  user_id: string;
  description: string;
};

export type MinecraftLinkDto = {
  player: string;
  linkedAt: string | null;
};

export type AuthUserDto = {
  id: string;
  discordId: string;
  username: string;
  globalName: string | null;
  avatarUrl: string | null;
  isSponsor: boolean;
  createdAt: string;
  description: string;
  linked: boolean;
  minecraft: MinecraftLinkDto | null;
};

export type DiscordMe = {
  id: string;
  username: string;
  global_name?: unknown;
  avatar?: unknown;
};

export type AuthSessionDto = {
  authenticated: boolean;
  user: AuthUserDto | null;
};
