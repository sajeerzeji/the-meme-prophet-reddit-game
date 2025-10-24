import { useState, useEffect, useCallback } from 'react';
import type { Battle } from '../../server/api/battle';
import type { Meme } from '../../server/api/memes';
import type { UserProfile } from '../../server/api/users';
import type { VoteType } from '../../shared/types';

export function useBattle() {
  const [battle, setBattle] = useState<Battle | null>(null);
  const [username, setUsername] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchBattle = async () => {
      try {
        setLoading(true);
        
        const response = await fetch('/api/battle');
        const data = await response.json();
        
        if (mounted && response.ok) {
          setBattle(data.battle);
          setUsername(data.username);
          setError(null);
        } else if (mounted) {
          setError(data.error || 'Failed to fetch battle');
        }
      } catch (err) {
        if (mounted) {
          setError('Network error');
          console.error('Battle fetch error:', err);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Fetch only once on mount - NO AUTO-RELOAD
    fetchBattle();
    
    return () => {
      mounted = false;
    };
  }, []); // Empty dependency array - only run once

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/battle');
      const data = await response.json();
      if (response.ok) {
        setBattle(data.battle);
        setUsername(data.username);
        setError(null);
      }
    } catch (err) {
      console.error('Refresh error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  return { battle, username, loading, error, refresh };
}

export function usePrediction() {
  const submitPrediction = async (imageId: number) => {
    const response = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageId }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to submit prediction');
    }
    
    return response.json();
  };

  const getPrediction = async () => {
    const response = await fetch('/api/prediction');
    if (!response.ok) {
      throw new Error('Failed to get prediction');
    }
    return response.json();
  };

  return { submitPrediction, getPrediction };
}

export function useMeme() {
  const [userMeme, setUserMeme] = useState<Meme | null>(null);

  const submitMeme = async (
    imageId: number,
    imageUrl: string,
    topText: string,
    bottomText: string
  ) => {
    const response = await fetch('/api/meme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageId, imageUrl, topText, bottomText }),
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to submit meme');
    }
    
    const data = await response.json();
    setUserMeme(data.meme);
    return data;
  };

  const fetchUserMeme = useCallback(async () => {
    try {
      const response = await fetch('/api/my-meme');
      const data = await response.json();
      setUserMeme(data.meme);
    } catch (err) {
      console.error('Failed to fetch user meme:', err);
    }
  }, []);

  useEffect(() => {
    fetchUserMeme();
  }, [fetchUserMeme]);

  return { userMeme, submitMeme, refresh: fetchUserMeme };
}

export function useMemes(shouldPoll: boolean = false) {
  const [memes, setMemes] = useState<Meme[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMemes = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/memes');
      const data = await response.json();
      setMemes(data.memes || []);
    } catch (err) {
      console.error('Failed to fetch memes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMemes();
    // Only poll if shouldPoll is true (during voting/results)
    if (!shouldPoll) return;
    
    const interval = setInterval(fetchMemes, 3000);
    return () => clearInterval(interval);
  }, [fetchMemes, shouldPoll]);

  return { memes, loading, refresh: fetchMemes };
}

export function useVote() {
  const castVote = async (memeId: number, voteType: VoteType) => {
    const response = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memeId, voteType }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to cast vote');
    }
    
    return response.json();
  };

  return { castVote };
}

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/profile');
      const data = await response.json();
      setProfile(data.profile);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { profile, loading, refresh: fetchProfile };
}

export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/leaderboard');
      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return { leaderboard, loading, refresh: fetchLeaderboard };
}
