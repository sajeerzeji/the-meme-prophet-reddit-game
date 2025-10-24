import { redis } from '@devvit/web/server';
import { getMeme, updateMeme } from './memes';
import type { VoteType } from '../../shared/types';

export interface Vote {
  userId: string;
  username: string;
  memeId: number;
  voteType: VoteType;
  timestamp: number;
}

export async function castVote(
  postId: string,
  battleId: string,
  userId: string,
  username: string,
  memeId: number,
  voteType: VoteType
): Promise<{ success: boolean; newScore: number }> {
  const voteKey = `vote:${postId}:${battleId}:${userId}:${memeId}:${voteType}`;
  
  // Check if user already voted this type for this meme
  const existingVote = await redis.get(voteKey);
  
  const meme = await getMeme(postId, battleId, memeId);
  if (!meme) {
    throw new Error('Meme not found');
  }

  if (existingVote) {
    // Remove vote
    await redis.del(voteKey);
    
    // Decrement vote count
    switch (voteType) {
      case 'funny':
        meme.votesFunny = Math.max(0, meme.votesFunny - 1);
        break;
      case 'quality':
        meme.votesQuality = Math.max(0, meme.votesQuality - 1);
        break;
      case 'savage':
        meme.votesSavage = Math.max(0, meme.votesSavage - 1);
        break;
    }
  } else {
    // Add vote
    const vote: Vote = {
      userId,
      username,
      memeId,
      voteType,
      timestamp: Date.now(),
    };
    
    await redis.set(voteKey, JSON.stringify(vote));

    // Track voters for notifications (deduped list stored as JSON array)
    const listKey = `participants:${postId}:${battleId}:voters`;
    const existingList = await redis.get(listKey);
    let arr: string[] = [];
    if (existingList) {
      try { arr = JSON.parse(existingList); } catch {}
    }
    if (username && !arr.includes(username)) {
      arr.push(username);
      await redis.set(listKey, JSON.stringify(arr));
    }
    
    // Increment vote count
    switch (voteType) {
      case 'funny':
        meme.votesFunny++;
        break;
      case 'quality':
        meme.votesQuality++;
        break;
      case 'savage':
        meme.votesSavage++;
        break;
    }
  }

  // Update total score
  meme.totalScore = meme.votesFunny + meme.votesQuality + meme.votesSavage;
  
  await updateMeme(postId, battleId, meme);

  return {
    success: true,
    newScore: meme.totalScore,
  };
}

export async function getUserVotes(
  postId: string,
  battleId: string,
  userId: string
): Promise<Vote[]> {
  // Get user's vote keys from a list
  const voteKeysStr = await redis.get(`votes:${postId}:${battleId}:user:${userId}`);
  if (!voteKeysStr) return [];
  
  const voteKeys: string[] = JSON.parse(voteKeysStr);
  const votes = await Promise.all(
    voteKeys.map(async (key: string) => {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    })
  );
  
  return votes.filter((v: Vote | null): v is Vote => v !== null);
}

export async function getMemeVotes(
  postId: string,
  battleId: string,
  memeId: number
): Promise<{ funny: number; quality: number; savage: number; total: number }> {
  const meme = await getMeme(postId, battleId, memeId);
  
  if (!meme) {
    return { funny: 0, quality: 0, savage: 0, total: 0 };
  }

  return {
    funny: meme.votesFunny,
    quality: meme.votesQuality,
    savage: meme.votesSavage,
    total: meme.totalScore,
  };
}
