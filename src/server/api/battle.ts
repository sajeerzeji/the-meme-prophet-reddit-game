import { reddit, redis } from '@devvit/web/server';
import { updateMeme } from './memes';
import { ensureReadyImages } from './templatesProvider';
import type { BattleStatus } from '../../shared/types';

export interface Battle {
  id: string;
  status: BattleStatus;
  startTime: number;
  predictionEndTime: number;
  creationEndTime: number;
  votingEndTime: number;
  images: Array<{ id: number; url: string; description: string }>;
  participants: string[];
  winnerId?: number;
  imageVersion?: number; // Track which version of images this battle uses
}

const BATTLE_DURATION = {
  prediction: 3 * 60 * 1000, // 3 minutes
  creation: 10 * 60 * 1000, // 10 minutes
  voting: 10 * 60 * 1000, // 10 minutes
  results: 60 * 1000, // 1 minute
};

// No caching - always use fresh battles with latest images

// Removed getCurrentBattle - no caching needed

export async function createNewBattle(postId: string): Promise<Battle> {
  const now = Date.now();
  // Ensure we return only fully-ready, real image URLs hosted by Reddit
  const images = await ensureReadyImages(4);

  console.log('Creating NEW battle with images:', images.map((i: any) => i.description));

  const battle: Battle = {
    id: `${postId}_${now}`,
    status: 'prediction',
    startTime: now,
    predictionEndTime: now + BATTLE_DURATION.prediction,
    creationEndTime: now + BATTLE_DURATION.prediction + BATTLE_DURATION.creation,
    votingEndTime: now + BATTLE_DURATION.prediction + BATTLE_DURATION.creation + BATTLE_DURATION.voting,
    images,
    participants: [],
  };

  // Store battle in Redis for the duration of the game
  await redis.set(`battle:${postId}:current`, JSON.stringify(battle));
  await redis.set(`battle:${postId}:${battle.id}`, JSON.stringify(battle));

  console.log('Battle created and stored:', battle.id);
  return battle;
}

// Removed updateBattlePhase - no longer needed without caching

export async function getBattleState(postId: string): Promise<Battle> {
  console.log('getBattleState called for postId:', postId);
  
  // Check if there's an active battle
  const existingBattleData = await redis.get(`battle:${postId}:current`);
  
  if (existingBattleData) {
    const battle: Battle = JSON.parse(existingBattleData);
    console.log('Found existing battle:', battle.id, 'with images:', battle.images.map(i => i.description));

    const now = Date.now();

    // Derive status by time
    let newStatus: BattleStatus;
    if (now < battle.predictionEndTime) newStatus = 'prediction';
    else if (now < battle.creationEndTime) newStatus = 'creation';
    else if (now < battle.votingEndTime) newStatus = 'voting';
    else newStatus = 'completed';

    let mutated = false;
    if (battle.status !== newStatus) {
      battle.status = newStatus;
      mutated = true;
    }

    // On completion, compute winner once
    if (newStatus === 'completed' && !battle.winnerId) {
      const memes = await getAllMemes(postId, battle.id);
      if (memes.length > 0) {
        const sorted = [...memes].sort((a: any, b: any) => (b.totalScore || 0) - (a.totalScore || 0));
        const winner = sorted[0];
        if (winner) {
          winner.isWinner = true;
          try {
            await updateMeme(postId, battle.id, winner as any);
          } catch (e) {
            console.warn('Failed to persist winner meme flag:', (e as Error).message);
          }
          battle.winnerId = winner.imageId;
          mutated = true;
        }
      }
    }

    // Handle notifications by phase (idempotent)
    const postUrl = `https://www.reddit.com/comments/${postId.replace(/^t3_/,'')}`;
    const notifyKeyBase = `notify:${postId}:${battle.id}`;
    async function loadList(key: string): Promise<string[]> {
      const raw = await redis.get(key);
      if (!raw) return [];
      try { return JSON.parse(raw); } catch { return []; }
    }
    async function sendPMsOnce(keySuffix: string, usernames: string[], subject: string, text: string) {
      const flagKey = `${notifyKeyBase}:${keySuffix}`;
      const already = await redis.get(flagKey);
      if (already) return; // already sent
      const unique = Array.from(new Set(usernames.filter((u) => !!u && u !== 'anonymous')));
      for (const u of unique) {
        try {
          await reddit.sendPrivateMessage({ to: u, subject, text });
        } catch (e) {
          console.warn('PM failed to', u, (e as Error).message);
        }
      }
      await redis.set(flagKey, '1');
    }

    // Persist any mutation
    if (mutated) {
      await redis.set(`battle:${postId}:current`, JSON.stringify(battle));
      await redis.set(`battle:${postId}:${battle.id}`, JSON.stringify(battle));
    }

    // After persistence, determine and send notifications for the derived phase
    if (newStatus === 'creation') {
      const predictors = await loadList(`participants:${postId}:${battle.id}:predictors`);
      await sendPMsOnce(
        'creation-start',
        predictors,
        'Meme Prophet: Creation started',
        `Creation has started! Submit your meme now: ${postUrl}`
      );
    } else if (newStatus === 'voting') {
      const predictors = await loadList(`participants:${postId}:${battle.id}:predictors`);
      const submitters = await loadList(`participants:${postId}:${battle.id}:submitters`);
      await sendPMsOnce(
        'voting-start',
        [...predictors, ...submitters],
        'Meme Prophet: Voting started',
        `Voting is live! Cast your votes: ${postUrl}`
      );
    } else if (newStatus === 'completed') {
      const predictors = await loadList(`participants:${postId}:${battle.id}:predictors`);
      const submitters = await loadList(`participants:${postId}:${battle.id}:submitters`);
      const voters = await loadList(`participants:${postId}:${battle.id}:voters`);
      await sendPMsOnce(
        'results-ready',
        [...predictors, ...submitters, ...voters],
        'Meme Prophet: Results are in',
        `Results are in! See the winner: ${postUrl}`
      );
    }

    // If still within results view window, return it; else expire and create new
    if (now < battle.votingEndTime + BATTLE_DURATION.results) {
      return battle;
    }

    console.log('Battle expired, deleting');
    await redis.del(`battle:${postId}:current`);
  }
  
  console.log('No active battle, creating new one');
  // Create new battle
  const battle = await createNewBattle(postId);
  return battle;
}

export async function getAllMemes(postId: string, battleId: string) {
  // Get meme IDs from a set
  const memeIdsStr = await redis.get(`battle:${postId}:${battleId}:memeIds`);
  if (!memeIdsStr) return [];
  
  const memeIds: number[] = JSON.parse(memeIdsStr);
  const memes = await Promise.all(
    memeIds.map(async (id) => {
      const data = await redis.get(`meme:${postId}:${battleId}:${id}`);
      return data ? JSON.parse(data) : null;
    })
  );
  return memes.filter((m) => m !== null);
}
