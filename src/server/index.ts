import express from 'express';
import { InitResponse, IncrementResponse, DecrementResponse } from '../shared/types/api';
import { redis, reddit, createServer, context, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';
import { getBattleState } from './api/battle';
import { ensureReadyImages } from './api/templatesProvider';
import { savePrediction, getPrediction } from './api/predictions';
import { createMeme, getAllMemes, getUserMeme } from './api/memes';
import { castVote, getUserVotes } from './api/votes';
import { getUserProfile, recordBattleParticipation, getLeaderboard } from './api/users';

const app = express();

// Middleware for JSON body parsing
app.use(express.json());
// Middleware for URL-encoded body parsing
app.use(express.urlencoded({ extended: true }));
// Middleware for plain text body parsing
app.use(express.text());

const router = express.Router();

router.get<{ postId: string }, InitResponse | { status: string; message: string }>(
  '/api/init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      console.error('API Init Error: postId not found in devvit context');
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const [count, username] = await Promise.all([
        redis.get('count'),
        reddit.getCurrentUsername(),
      ]);

      res.json({
        type: 'init',
        postId: postId,
        count: count ? parseInt(count) : 0,
        username: username ?? 'anonymous',
      });
    } catch (error) {
      console.error(`API Init Error for post ${postId}:`, error);
      let errorMessage = 'Unknown error during initialization';
      if (error instanceof Error) {
        errorMessage = `Initialization failed: ${error.message}`;
      }
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

router.post<{ postId: string }, IncrementResponse | { status: string; message: string }, unknown>(
  '/api/increment',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', 1),
      postId,
      type: 'increment',
    });
  }
);

router.post<{ postId: string }, DecrementResponse | { status: string; message: string }, unknown>(
  '/api/decrement',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', -1),
      postId,
      type: 'decrement',
    });
  }
);

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    // Prewarm a pool of images so first load shows real photos instantly
    console.log('App installed - prewarming meme images...');
    await ensureReadyImages(24);
    
    const post = await createPost();

    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

// ========== MEME PROPHET API ENDPOINTS ==========

// Get current battle state
router.get('/api/battle', async (_req, res): Promise<void> => {
  try {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({ error: 'postId required' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const battle = await getBattleState(postId);
    
    // Add cache-busting headers to prevent browser caching
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    res.json({ 
      battle,
      username: username ?? 'anonymous'
    });
  } catch (error) {
    console.error('Battle state error:', error);
    res.status(500).json({ error: 'Failed to get battle state' });
  }
});

// Submit prediction
router.post('/api/predict', async (req, res): Promise<void> => {
  try {
    const { postId } = context;
    const { imageId } = req.body;
    
    if (!postId || !imageId) {
      res.status(400).json({ error: 'postId and imageId required' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    const battle = await getBattleState(postId);

    // Enforce prediction window
    const now = Date.now();
    if (!(now < battle.predictionEndTime)) {
      res.status(403).json({ error: 'Prediction window closed' });
      return;
    }

    console.log('POST /api/predict called', { postId, battleId: battle.id, userId, imageId });
    const prediction = await savePrediction(postId, battle.id, userId, username ?? 'anonymous', imageId);
    console.log('POST /api/predict success', { prediction });
    res.json({ success: true, prediction });
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ error: 'Failed to save prediction' });
  }
});

// Get user's prediction
router.get('/api/prediction', async (_req, res): Promise<void> => {
  try {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({ error: 'postId required' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    const battle = await getBattleState(postId);
    console.log('GET /api/prediction called', { postId, battleId: battle.id, userId });
    const prediction = await getPrediction(postId, battle.id, userId);
    console.log('GET /api/prediction result', { prediction });
    
    res.json({ prediction });
  } catch (error) {
    console.error('Get prediction error:', error);
    res.status(500).json({ error: 'Failed to get prediction' });
  }
});

// Submit meme
router.post('/api/meme', async (req, res): Promise<void> => {
  try {
    const { postId, subredditName } = context;
    const { imageId, imageUrl, topText, bottomText } = req.body;
    
    if (!postId || !imageId || !imageUrl) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    const battle = await getBattleState(postId);

    // Enforce creation window
    const now = Date.now();
    if (!(now >= battle.predictionEndTime && now < battle.creationEndTime)) {
      res.status(403).json({ error: 'Creation window closed' });
      return;
    }

    const meme = await createMeme(
      postId,
      battle.id,
      userId,
      username ?? 'anonymous',
      subredditName ?? 'unknown',
      imageId,
      imageUrl,
      topText || '',
      bottomText || ''
    );
    
    res.json({ success: true, meme });
  } catch (error) {
    console.error('Meme creation error:', error);
    res.status(500).json({ error: (error as Error).message || 'Failed to create meme' });
  }
});

// Get all memes for current battle
router.get('/api/memes', async (_req, res): Promise<void> => {
  try {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({ error: 'postId required' });
      return;
    }

    const battle = await getBattleState(postId);
    const memes = await getAllMemes(postId, battle.id);
    res.json({ memes });
  } catch (error) {
    console.error('Get memes error:', error);
    res.status(500).json({ error: 'Failed to get memes' });
  }
});

// Get user's meme
router.get('/api/my-meme', async (_req, res): Promise<void> => {
  try {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({ error: 'postId required' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    const battle = await getBattleState(postId);

    const meme = await getUserMeme(postId, battle.id, userId);
    res.json({ meme });
  } catch (error) {
    console.error('Get user meme error:', error);
    res.status(500).json({ error: 'Failed to get meme' });
  }
});

// Cast vote
router.post('/api/vote', async (req, res): Promise<void> => {
  try {
    const { postId } = context;
    const { memeId, voteType } = req.body;
    
    if (!postId || !memeId || !voteType) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    const battle = await getBattleState(postId);

    // Enforce voting window
    const now = Date.now();
    if (!(now >= battle.creationEndTime && now < battle.votingEndTime)) {
      res.status(403).json({ error: 'Voting window closed' });
      return;
    }

    const result = await castVote(postId, battle.id, userId, username ?? 'anonymous', memeId, voteType);
    res.json(result);
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ error: 'Failed to cast vote' });
  }
});

// Get user profile
router.get('/api/profile', async (_req, res): Promise<void> => {
  try {
    const username = await reddit.getCurrentUsername();
    const userId = username ?? 'anonymous';
    
    const profile = await getUserProfile(userId);
    res.json({ profile });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Get leaderboard
router.get('/api/leaderboard', async (_req, res): Promise<void> => {
  try {
    const leaderboard = await getLeaderboard(10);
    res.json({ leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to get leaderboard' });
  }
});

// Clear all Redis cache (for testing/debugging)
router.post('/api/clear-cache', async (_req, res): Promise<void> => {
  try {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({ error: 'postId required' });
      return;
    }

    // Delete current battle to force recreation
    await redis.del(`battle:${postId}:current`);
    
    console.log('Cache cleared for postId:', postId);
    
    res.json({ 
      success: true, 
      message: 'Cache cleared! Refresh the page to see new images.',
    });
  } catch (error) {
    console.error('Clear cache error:', error);
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

// Use router middleware
app.use(router);

// Get port from environment variable with fallback
const port = getServerPort();

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(port);
