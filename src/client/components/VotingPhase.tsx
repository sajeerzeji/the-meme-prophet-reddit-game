import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Meme, VoteType } from '../../shared/types';

interface Props {
  memes: Meme[];
  timeRemaining: number;
  onVote: (memeId: number, voteType: VoteType) => void;
}

export const VotingPhase = ({ memes, timeRemaining, onVote }: Props) => {
  const [userVotes, setUserVotes] = useState<Map<number, Set<VoteType>>>(new Map());
  const [selectedMeme, setSelectedMeme] = useState<number | null>(null);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVote = (memeId: number, voteType: VoteType) => {
    const memeVotes = userVotes.get(memeId) || new Set<VoteType>();
    
    if (memeVotes.has(voteType)) {
      // Remove vote
      memeVotes.delete(voteType);
    } else {
      // Add vote (max 3 votes per meme - one of each type)
      memeVotes.add(voteType);
    }
    
    const newVotes = new Map(userVotes);
    newVotes.set(memeId, memeVotes);
    setUserVotes(newVotes);
    
    onVote(memeId, voteType);
  };

  const hasVoted = (memeId: number, voteType: VoteType) => {
    return userVotes.get(memeId)?.has(voteType) || false;
  };

  const voteButtons = [
    { type: 'funny' as VoteType, emoji: '😂', label: 'Funny', color: 'bg-yellow-500' },
    { type: 'quality' as VoteType, emoji: '⭐', label: 'Quality', color: 'bg-blue-500' },
    { type: 'savage' as VoteType, emoji: '🔥', label: 'Savage', color: 'bg-red-500' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6 pt-4"
      >
        <h1 className="text-4xl font-bold text-gray-900 mb-2">🔥 Vote for the Best!</h1>
        <p className="text-lg text-gray-600">Cast your votes - you can vote multiple times!</p>
      </motion.div>

      {/* Timer */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="bg-white rounded-full px-6 py-3 shadow-lg mb-8 mx-auto w-fit"
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">⏱️</span>
          <span className="text-2xl font-mono font-bold text-purple-600">
            {formatTime(timeRemaining)}
          </span>
        </div>
      </motion.div>

      {/* Memes Grid */}
      <div className="max-w-6xl mx-auto">
        {memes.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-xl shadow-lg p-8 text-center"
          >
            <p className="text-gray-600 text-lg">
              No memes submitted yet... Waiting for creators!
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence>
              {memes.map((meme, index) => (
                <motion.div
                  key={meme.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow"
                >
                  {/* Meme Preview */}
                  <div 
                    className="relative cursor-pointer"
                    onClick={() => setSelectedMeme(selectedMeme === meme.id ? null : meme.id)}
                  >
                    {/* Top Text */}
                    {meme.topText && (
                      <div className="absolute top-4 left-0 right-0 text-center z-10">
                        <p 
                          className="text-white text-xl md:text-2xl font-black uppercase tracking-wider px-4"
                          style={{ 
                            textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' 
                          }}
                        >
                          {meme.topText}
                        </p>
                      </div>
                    )}

                    {/* Image */}
                    <div className="aspect-square bg-gray-100">
                      <img
                        src={meme.imageUrl}
                        alt="Meme"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Bottom Text */}
                    {meme.bottomText && (
                      <div className="absolute bottom-4 left-0 right-0 text-center z-10">
                        <p 
                          className="text-white text-xl md:text-2xl font-black uppercase tracking-wider px-4"
                          style={{ 
                            textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' 
                          }}
                        >
                          {meme.bottomText}
                        </p>
                      </div>
                    )}

                    {/* Rank Badge */}
                    {meme.rank && meme.rank <= 3 && (
                      <div className="absolute top-2 right-2 bg-gradient-to-br from-yellow-400 to-orange-500 text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-lg shadow-lg">
                        #{meme.rank}
                      </div>
                    )}
                  </div>

                  {/* Creator Info */}
                  <div className="p-4 border-t border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900">u/{meme.username}</p>
                        <p className="text-xs text-gray-500">r/{meme.subreddit}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-purple-600">{meme.totalScore}</p>
                        <p className="text-xs text-gray-500">total votes</p>
                      </div>
                    </div>

                    {/* Vote Buttons */}
                    <div className="flex gap-2">
                      {voteButtons.map((btn) => {
                        const voted = hasVoted(meme.id, btn.type);
                        const voteCount = meme[`votes${btn.type.charAt(0).toUpperCase() + btn.type.slice(1)}` as keyof Meme] as number;
                        
                        return (
                          <motion.button
                            key={btn.type}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleVote(meme.id, btn.type)}
                            className={`
                              flex-1 py-2 px-3 rounded-lg font-semibold text-sm transition-all
                              ${voted 
                                ? `${btn.color} text-white shadow-lg` 
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }
                            `}
                          >
                            <div className="flex flex-col items-center">
                              <span className="text-xl">{btn.emoji}</span>
                              <span className="text-xs mt-1">{voteCount}</span>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Live Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mt-8 max-w-4xl mx-auto bg-white rounded-xl shadow-lg p-6"
      >
        <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">📊 Live Leaderboard</h3>
        <div className="space-y-2">
          {memes
            .sort((a, b) => b.totalScore - a.totalScore)
            .slice(0, 5)
            .map((meme, index) => (
              <motion.div
                key={meme.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-gray-400">#{index + 1}</span>
                  <div>
                    <p className="font-semibold text-gray-900">u/{meme.username}</p>
                    <p className="text-xs text-gray-500">
                      {meme.topText || meme.bottomText ? 
                        `"${(meme.topText || meme.bottomText).slice(0, 30)}..."` : 
                        'Meme'
                      }
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm">😂 {meme.votesFunny}</span>
                  <span className="text-sm">⭐ {meme.votesQuality}</span>
                  <span className="text-sm">🔥 {meme.votesSavage}</span>
                  <span className="text-xl font-bold text-purple-600">{meme.totalScore}</span>
                </div>
              </motion.div>
            ))}
        </div>
      </motion.div>

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="mt-6 text-center text-gray-600 max-w-2xl mx-auto"
      >
        <p className="text-sm">
          💡 You can vote for multiple memes! Each vote type counts separately.
        </p>
      </motion.div>
    </div>
  );
};
