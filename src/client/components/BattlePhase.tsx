import { useState, useEffect } from 'react';
import { PredictionPhase } from './PredictionPhase';
import { CreationPhase } from './CreationPhase';
import { VotingPhase } from './VotingPhase';
import { ResultsPhase } from './ResultsPhase';
import { LoadingScreen } from './LoadingScreen';
import { useBattle, usePrediction, useMeme, useMemes, useVote } from '../hooks/useApi';
import type { Image } from '../../shared/types';

export const BattlePhase = () => {
  // Use real API hooks
  const { battle, username, loading, error } = useBattle();
  const { submitPrediction, getPrediction } = usePrediction();
  const { userMeme, submitMeme } = useMeme();
  // Only poll memes during voting and results phases
  const shouldPollMemes = battle?.status === 'voting' || battle?.status === 'completed';
  const { memes, loading: memesLoading } = useMemes(shouldPollMemes);
  const { castVote } = useVote();
  
  const [localPrediction, setLocalPrediction] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);

  // Calculate time remaining based on battle state
  useEffect(() => {
    if (!battle) return;
    
    const now = Date.now();
    let endTime = 0;
    
    switch (battle.status) {
      case 'prediction':
        endTime = battle.predictionEndTime;
        break;
      case 'creation':
        endTime = battle.creationEndTime;
        break;
      case 'voting':
        endTime = battle.votingEndTime;
        break;
      case 'completed':
        endTime = battle.votingEndTime + 60000; // 1 min to view results
        break;
    }
    
    const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
    setTimeRemaining(remaining);
    
    const timer = setInterval(() => {
      const newRemaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      setTimeRemaining(newRemaining);
    }, 1000);
    
    return () => clearInterval(timer);
  }, [battle]);

  // Load existing prediction on mount/when battle changes to persist locked state
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const resp = await getPrediction();
        const existing = resp?.prediction;
        if (mounted && existing && typeof existing.imageId === 'number') {
          console.log('[BattlePhase] Restored locked prediction:', existing.imageId);
          setLocalPrediction(existing.imageId);
        }
      } catch (e) {
        console.warn('[BattlePhase] Failed to load prediction:', e);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [battle, getPrediction]);

  const handlePredict = async (imageId: number) => {
    try {
      await submitPrediction(imageId);
      setLocalPrediction(imageId);
    } catch (err) {
      console.error('Failed to submit prediction:', err);
    }
  };

  const handleCreateMeme = async (topText: string, bottomText: string) => {
    if (!battle || !localPrediction) return;
    
    const selectedImage = battle.images.find(img => img.id === localPrediction);
    if (!selectedImage) return;
    
    try {
      await submitMeme(localPrediction, selectedImage.url, topText, bottomText);
    } catch (err) {
      console.error('Failed to submit meme:', err);
      alert((err as Error).message || 'Failed to submit meme');
    }
  };

  const handleVote = async (memeId: number, voteType: any) => {
    try {
      await castVote(memeId, voteType);
    } catch (err) {
      console.error('Failed to cast vote:', err);
    }
  };
  
  // Show loading screen
  if (loading || !battle) {
    return <LoadingScreen />;
  }
  
  // Show error if any
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg">
          <p className="text-2xl font-bold text-red-600 mb-4">⚠️ Error</p>
          <p className="text-gray-700">{error}</p>
        </div>
      </div>
    );
  }
  
  const images: Image[] = battle.images || [];
  const phase = battle.status;
  const selectedImage = localPrediction ? images.find(img => img.id === localPrediction) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      {phase === 'prediction' && (
        <PredictionPhase
          images={images}
          timeRemaining={timeRemaining}
          onPredict={handlePredict}
          userPrediction={localPrediction}
        />
      )}

      {phase === 'creation' && (
        <CreationPhase
          selectedImage={selectedImage || images[0]}
          timeRemaining={timeRemaining}
          onSubmit={handleCreateMeme}
          existingMeme={userMeme ? {
            topText: userMeme.topText,
            bottomText: userMeme.bottomText
          } : null}
        />
      )}

      {phase === 'voting' && (
        <VotingPhase
          memes={memes}
          timeRemaining={timeRemaining}
          onVote={handleVote}
        />
      )}

      {phase === 'completed' && (
        <ResultsPhase 
          winner={memes.find(m => m.isWinner) || null}
          topMemes={[...memes].sort((a, b) => b.totalScore - a.totalScore)}
          userMeme={userMeme}
          userPrediction={localPrediction || undefined}
          correctPrediction={battle.winnerId ? localPrediction === battle.winnerId : false}
          xpEarned={250}
          onNext={() => window.location.reload()} 
        />
      )}
    </div>
  );
};
