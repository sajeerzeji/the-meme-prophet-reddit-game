import { redis } from '@devvit/web/server';

export interface UserProfile {
  userId: string;
  username: string;
  totalXP: number;
  level: number;
  battlesPlayed: number;
  memesCreated: number;
  votesGiven: number;
  correctPredictions: number;
  totalPredictions: number;
  wins: number;
  topThreeFinishes: number;
  achievements: string[];
  createdAt: Date;
  lastActive: Date;
}

const XP_PER_LEVEL = 1000;

export async function getUserProfile(userId: string): Promise<UserProfile> {
  const data = await redis.get(`user:${userId}`);
  
  if (data) {
    return JSON.parse(data);
  }

  // Create new profile
  const profile: UserProfile = {
    userId,
    username: '',
    totalXP: 0,
    level: 1,
    battlesPlayed: 0,
    memesCreated: 0,
    votesGiven: 0,
    correctPredictions: 0,
    totalPredictions: 0,
    wins: 0,
    topThreeFinishes: 0,
    achievements: [],
    createdAt: new Date(),
    lastActive: new Date(),
  };

  await redis.set(`user:${userId}`, JSON.stringify(profile));
  
  // Add to global user list
  const userIdsStr = await redis.get('global:userIds');
  const userIds: string[] = userIdsStr ? JSON.parse(userIdsStr) : [];
  if (!userIds.includes(userId)) {
    userIds.push(userId);
    await redis.set('global:userIds', JSON.stringify(userIds));
  }
  
  return profile;
}

export async function updateUserProfile(profile: UserProfile): Promise<void> {
  profile.lastActive = new Date();
  profile.level = Math.floor(profile.totalXP / XP_PER_LEVEL) + 1;
  await redis.set(`user:${profile.userId}`, JSON.stringify(profile));
}

export async function addXP(
  userId: string,
  amount: number,
  reason: string
): Promise<{ newXP: number; newLevel: number; leveledUp: boolean }> {
  const profile = await getUserProfile(userId);
  const oldLevel = profile.level;
  
  profile.totalXP += amount;
  profile.level = Math.floor(profile.totalXP / XP_PER_LEVEL) + 1;
  
  await updateUserProfile(profile);

  return {
    newXP: profile.totalXP,
    newLevel: profile.level,
    leveledUp: profile.level > oldLevel,
  };
}

export async function recordBattleParticipation(
  userId: string,
  username: string,
  stats: {
    memeCreated: boolean;
    predictionMade: boolean;
    predictionCorrect: boolean;
    votesCast: number;
    placement?: number;
    won: boolean;
  }
): Promise<number> {
  const profile = await getUserProfile(userId);
  profile.username = username;
  profile.battlesPlayed++;

  let xpEarned = 50; // Base XP for participation

  if (stats.memeCreated) {
    profile.memesCreated++;
    xpEarned += 100;
  }

  if (stats.predictionMade) {
    profile.totalPredictions++;
    if (stats.predictionCorrect) {
      profile.correctPredictions++;
      xpEarned += 150; // Bonus for correct prediction
    }
  }

  profile.votesGiven += stats.votesCast;
  xpEarned += stats.votesCast * 5;

  if (stats.won) {
    profile.wins++;
    xpEarned += 500;
    checkAchievement(profile, 'first_win');
  }

  if (stats.placement && stats.placement <= 3) {
    profile.topThreeFinishes++;
    xpEarned += 200;
  }

  profile.totalXP += xpEarned;
  profile.level = Math.floor(profile.totalXP / XP_PER_LEVEL) + 1;

  await updateUserProfile(profile);

  return xpEarned;
}

function checkAchievement(profile: UserProfile, achievement: string): void {
  if (!profile.achievements.includes(achievement)) {
    profile.achievements.push(achievement);
  }
}

export async function getLeaderboard(
  limit: number = 10
): Promise<UserProfile[]> {
  // Get user IDs from a global list
  const userIdsStr = await redis.get('global:userIds');
  if (!userIdsStr) return [];
  
  const userIds: string[] = JSON.parse(userIdsStr);
  const profiles = await Promise.all(
    userIds.map(async (userId: string) => {
      const data = await redis.get(`user:${userId}`);
      return data ? JSON.parse(data) : null;
    })
  );

  return profiles
    .filter((p: UserProfile | null): p is UserProfile => p !== null)
    .sort((a: UserProfile, b: UserProfile) => b.totalXP - a.totalXP)
    .slice(0, limit);
}
