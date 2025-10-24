import { motion } from 'framer-motion';
import { useLeaderboard } from '../hooks/useApi';

export const Leaderboard = () => {
  const { leaderboard, loading } = useLeaderboard();

  if (loading) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600">Loading leaderboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-50 p-4">
      <div className="max-w-4xl mx-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl font-bold text-gray-900 mb-2">🏆 Leaderboard</h1>
          <p className="text-xl text-gray-600">Top Meme Prophets</p>
        </motion.div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {leaderboard.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-2xl text-gray-500">No players yet!</p>
              <p className="text-gray-400 mt-2">Be the first to play and claim the top spot!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {leaderboard.map((player, index) => {
                const medals = ['🥇', '🥈', '🥉'];
                const medal = index < 3 ? medals[index] : null;
                
                return (
                  <motion.div
                    key={player.userId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-6 flex items-center justify-between hover:bg-gray-50 transition-colors ${
                      index < 3 ? 'bg-gradient-to-r from-yellow-50 to-orange-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-4xl font-bold text-gray-300 w-12 text-center">
                        {medal || `#${index + 1}`}
                      </div>
                      
                      <div>
                        <p className="text-xl font-bold text-gray-900">
                          {player.username || `Player ${player.userId.slice(0, 8)}`}
                        </p>
                        <p className="text-sm text-gray-500">
                          Level {player.level} • {player.battlesPlayed} battles
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-3xl font-bold text-purple-600">
                        {player.totalXP.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">XP</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {leaderboard.slice(0, 3).map((player, index) => (
            <div
              key={player.userId}
              className="bg-white rounded-xl p-6 shadow-lg"
            >
              <p className="text-sm font-semibold text-gray-500 mb-2">
                {index === 0 ? '👑 Champion' : index === 1 ? '⭐ Runner-up' : '🎖️ Third Place'}
              </p>
              <p className="text-lg font-bold text-gray-900 mb-4">
                {player.username || 'Anonymous'}
              </p>
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Wins:</span>
                  <span className="font-semibold">{player.wins}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Memes:</span>
                  <span className="font-semibold">{player.memesCreated}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Accuracy:</span>
                  <span className="font-semibold">
                    {player.totalPredictions > 0
                      ? `${Math.round((player.correctPredictions / player.totalPredictions) * 100)}%`
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};
