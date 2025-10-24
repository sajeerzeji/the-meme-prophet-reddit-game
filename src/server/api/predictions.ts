import { redis } from '@devvit/web/server';

export interface Prediction {
  userId: string;
  username: string;
  battleId: string;
  imageId: number;
  timestamp: number;
}

export async function savePrediction(
  postId: string,
  battleId: string,
  userId: string,
  username: string,
  imageId: number
): Promise<Prediction> {
  const prediction: Prediction = {
    userId,
    username,
    battleId,
    imageId,
    timestamp: Date.now(),
  };

  await redis.set(
    `prediction:${postId}:${battleId}:${userId}`,
    JSON.stringify(prediction)
  );

  console.log('Saved prediction', {
    key: `prediction:${postId}:${battleId}:${userId}`,
    imageId,
    userId,
    username,
    battleId,
  });

  // Track predictors for notifications
  const listKey = `participants:${postId}:${battleId}:predictors`;
  const existing = await redis.get(listKey);
  let arr: string[] = [];
  if (existing) {
    try { arr = JSON.parse(existing); } catch {}
  }
  if (username && !arr.includes(username)) {
    arr.push(username);
    await redis.set(listKey, JSON.stringify(arr));
  }

  return prediction;
}

export async function getPrediction(
  postId: string,
  battleId: string,
  userId: string
): Promise<Prediction | null> {
  const data = await redis.get(`prediction:${postId}:${battleId}:${userId}`);
  return data ? JSON.parse(data) : null;
}

export async function checkPredictionCorrect(
  postId: string,
  battleId: string,
  userId: string,
  winningImageId: number
): Promise<boolean> {
  const prediction = await getPrediction(postId, battleId, userId);
  return prediction ? prediction.imageId === winningImageId : false;
}
