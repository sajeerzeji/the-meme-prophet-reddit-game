import { motion } from 'framer-motion';
import type { Meme } from '../../shared/types';

interface Props {
  winner: Meme | null;
  topMemes: Meme[];
  userMeme?: Meme;
  userPrediction?: number;
  correctPrediction: boolean;
  xpEarned: number;
  onNext: () => void;
}

export const ResultsPhase = ({ 
  winner, 
  topMemes, 
  userMeme, 
  userPrediction,
  correctPrediction, 
  xpEarned, 
  onNext 
}: Props) => {
  const userWon = userMeme?.id === winner?.id;
  const userPlaced = userMeme && topMemes.findIndex(m => m.id === userMeme.id) !== -1;
  const userRank = userMeme ? topMemes.findIndex(m => m.id === userMeme.id) + 1 : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 p-4">
      <div className="max-w-4xl mx-auto py-8">
        {/* Winner Announcement */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center mb-8"
        >
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-8xl mb-4"
          >
            🏆
          </motion.div>
          <h1 className="text-5xl font-bold text-gray-900 mb-2">Battle Complete!</h1>
          <p className="text-xl text-gray-600">And the winner is...</p>
        </motion.div>

        {/* Winner Card */}
        {winner && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-2xl shadow-2xl p-6 mb-8 border-4 border-yellow-400"
          >
            <div className="text-center mb-4">
              <span className="text-6xl">👑</span>
              <h2 className="text-3xl font-bold text-gray-900 mt-2">u/{winner.username}</h2>
              <p className="text-gray-600">r/{winner.subreddit}</p>
            </div>

            {/* Winner Meme */}
            <div className="relative bg-white rounded-xl overflow-hidden shadow-lg">
              {winner.topText && (
                <div className="absolute top-4 left-0 right-0 text-center z-10">
                  <p 
                    className="text-white text-2xl md:text-3xl font-black uppercase tracking-wider px-4"
                    style={{ 
                      textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' 
                    }}
                  >
                    {winner.topText}
                  </p>
                </div>
              )}

              <div className="aspect-square bg-gray-100">
                <img
                  src={winner.imageUrl}
                  alt="Winning meme"
                  className="w-full h-full object-contain"
                />
              </div>

              {winner.bottomText && (
                <div className="absolute bottom-4 left-0 right-0 text-center z-10">
                  <p 
                    className="text-white text-2xl md:text-3xl font-black uppercase tracking-wider px-4"
                    style={{ 
                      textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' 
                    }}
                  >
                    {winner.bottomText}
                  </p>
                </div>
              )}
            </div>

            {/* Winner Stats */}
            <div className="mt-4 flex justify-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-yellow-600">{winner.votesFunny}</p>
                <p className="text-sm text-gray-600">😂 Funny</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-600">{winner.votesQuality}</p>
                <p className="text-sm text-gray-600">⭐ Quality</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-red-600">{winner.votesSavage}</p>
                <p className="text-sm text-gray-600">🔥 Savage</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-bold text-purple-600">{winner.totalScore}</p>
                <p className="text-sm text-gray-600">Total</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* User Results */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-6"
        >
          <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">Your Results</h3>
          
          <div className="space-y-4">
            {/* User's Meme Performance */}
            {userMeme && (
              <div className={`p-4 rounded-lg ${userWon ? 'bg-yellow-50 border-2 border-yellow-400' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {userWon ? '🎉 You Won!' : userPlaced ? `🎖️ You Placed #${userRank}!` : '📊 Your Meme'}
                    </p>
                    <p className="text-sm text-gray-600">
                      "{userMeme.topText || userMeme.bottomText}"
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-purple-600">{userMeme.totalScore}</p>
                    <p className="text-xs text-gray-500">votes</p>
                  </div>
                </div>
              </div>
            )}

            {/* Prediction Result */}
            {userPrediction && (
              <div className={`p-4 rounded-lg ${correctPrediction ? 'bg-green-50 border-2 border-green-400' : 'bg-red-50 border-2 border-red-400'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {correctPrediction ? '✅ Correct Prediction!' : '❌ Wrong Prediction'}
                    </p>
                    <p className="text-sm text-gray-600">
                      {correctPrediction ? 'Bonus XP earned!' : 'Better luck next time!'}
                    </p>
                  </div>
                  <div className="text-2xl">
                    {correctPrediction ? '🎯' : '😅'}
                  </div>
                </div>
              </div>
            )}

            {/* XP Earned */}
            <div className="p-4 rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">XP Earned</p>
                  <p className="text-sm text-gray-600">Keep playing to level up!</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-purple-600">+{xpEarned}</p>
                  <p className="text-xs text-gray-500">XP</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Top 3 Leaderboard */}
        {topMemes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white rounded-xl shadow-lg p-6 mb-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">🏅 Top Memes</h3>
            <div className="space-y-3">
              {topMemes.slice(0, 3).map((meme, index) => {
                const medals = ['🥇', '🥈', '🥉'];
                return (
                  <motion.div
                    key={meme.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{medals[index]}</span>
                      <div>
                        <p className="font-semibold text-gray-900">u/{meme.username}</p>
                        <p className="text-xs text-gray-500">
                          "{(meme.topText || meme.bottomText || 'Meme').slice(0, 30)}..."
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm">😂 {meme.votesFunny}</span>
                      <span className="text-sm">⭐ {meme.votesQuality}</span>
                      <span className="text-sm">🔥 {meme.votesSavage}</span>
                      <span className="text-xl font-bold text-purple-600">{meme.totalScore}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Next Battle Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1 }}
          className="text-center"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onNext}
            className="px-12 py-5 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-full text-2xl font-bold shadow-2xl hover:shadow-3xl transition-all"
          >
            Next Battle 🚀
          </motion.button>
          <p className="text-sm text-gray-600 mt-4">
            New battle starts in 60 seconds...
          </p>
        </motion.div>
      </div>
    </div>
  );
};
