import { redis } from '@devvit/web/server';
import type { ModerationStatus } from '../../shared/types';

export interface Meme {
  id: number;
  userId: string;
  username: string;
  subreddit: string;
  battleId: string;
  imageId: number;
  imageUrl: string;
  topText: string;
  bottomText: string;
  votesFunny: number;
  votesQuality: number;
  votesSavage: number;
  totalScore: number;
  rank: number;
  isWinner: boolean;
  moderationStatus: ModerationStatus;
  createdAt: Date;
}

let memeIdCounter = 1;

export async function createMeme(
  postId: string,
  battleId: string,
  userId: string,
  username: string,
  subreddit: string,
  imageId: number,
  imageUrl: string,
  topText: string,
  bottomText: string
): Promise<Meme> {
  // Check if user already submitted
  const existing = await getUserMeme(postId, battleId, userId);
  if (existing) {
    throw new Error('User already submitted a meme for this battle');
  }

  const memeId = memeIdCounter++;
  
  const meme: Meme = {
    id: memeId,
    userId,
    username,
    subreddit,
    battleId,
    imageId,
    imageUrl,
    topText: topText.slice(0, 100),
    bottomText: bottomText.slice(0, 100),
    votesFunny: 0,
    votesQuality: 0,
    votesSavage: 0,
    totalScore: 0,
    rank: 0,
    isWinner: false,
    moderationStatus: 'approved', // Auto-approve for now
    createdAt: new Date(),
  };

  await redis.set(
    `meme:${postId}:${battleId}:${memeId}`,
    JSON.stringify(meme)
  );
  
  await redis.set(
    `meme:${postId}:${battleId}:user:${userId}`,
    JSON.stringify(meme)
  );

  // Track submitters for notifications (deduped list stored as JSON array)
  const listKey = `participants:${postId}:${battleId}:submitters`;
  const submitterListRaw = await redis.get(listKey);
  let submitterArr: string[] = [];
  if (submitterListRaw) {
    try { submitterArr = JSON.parse(submitterListRaw); } catch {}
  }
  if (username && !submitterArr.includes(username)) {
    submitterArr.push(username);
    await redis.set(listKey, JSON.stringify(submitterArr));
  }

  // Add meme ID to the battle's meme list
  const memeIdsStr = await redis.get(`battle:${postId}:${battleId}:memeIds`);
  const memeIds: number[] = memeIdsStr ? JSON.parse(memeIdsStr) : [];
  memeIds.push(memeId);
  await redis.set(`battle:${postId}:${battleId}:memeIds`, JSON.stringify(memeIds));

  return meme;
}

export async function getMeme(
  postId: string,
  battleId: string,
  memeId: number
): Promise<Meme | null> {
  const data = await redis.get(`meme:${postId}:${battleId}:${memeId}`);
  return data ? JSON.parse(data) : null;
}

export async function getUserMeme(
  postId: string,
  battleId: string,
  userId: string
): Promise<Meme | null> {
  const data = await redis.get(`meme:${postId}:${battleId}:user:${userId}`);
  return data ? JSON.parse(data) : null;
}

export async function getAllMemes(
  postId: string,
  battleId: string
): Promise<Meme[]> {
  // Get meme IDs from the battle's meme list
  const memeIdsStr = await redis.get(`battle:${postId}:${battleId}:memeIds`);
  if (!memeIdsStr) return [];
  
  const memeIds: number[] = JSON.parse(memeIdsStr);
  const memes = await Promise.all(
    memeIds.map(async (id: number) => {
      const data = await redis.get(`meme:${postId}:${battleId}:${id}`);
      return data ? JSON.parse(data) : null;
    })
  );
  
  return memes
    .filter((m: Meme | null): m is Meme => m !== null && m.moderationStatus === 'approved')
    .sort((a: Meme, b: Meme) => b.totalScore - a.totalScore)
    .map((m: Meme, index: number) => ({ ...m, rank: index + 1 }));
}

export async function updateMeme(
  postId: string,
  battleId: string,
  meme: Meme
): Promise<void> {
  await redis.set(
    `meme:${postId}:${battleId}:${meme.id}`,
    JSON.stringify(meme)
  );
  
  await redis.set(
    `meme:${postId}:${battleId}:user:${meme.userId}`,
    JSON.stringify(meme)
  );
}
