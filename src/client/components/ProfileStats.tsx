import { motion } from 'framer-motion';
import { useProfile } from '../hooks/useApi';

export const ProfileStats = () => {
  const { profile, loading } = useProfile();

  if (loading || !profile) {
    return (
      <div className="p-4 bg-white rounded-xl shadow-lg">
        <p className="text-gray-600">Loading profile...</p>
      </div>
    );
  }

  const xpToNextLevel = 1000 - (profile.totalXP % 1000);
  const xpProgress = (profile.totalXP % 1000) / 1000 * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-6 shadow-2xl"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">
            {profile.username || 'Meme Prophet'}
          </h2>
          <p className="text-lg text-purple-600 font-semibold">
            Level {profile.level}
          </p>
        </div>
        <div className="text-6xl">
          {profile.level >= 10 ? '👑' : profile.level >= 5 ? '⭐' : '🎮'}
        </div>
      </div>

      {/* XP Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>{profile.totalXP} XP</span>
          <span>{xpToNextLevel} XP to Level {profile.level + 1}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${xpProgress}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-purple-600">{profile.battlesPlayed}</p>
          <p className="text-sm text-gray-600">Battles</p>
        </div>
        
        <div className="bg-white rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-blue-600">{profile.memesCreated}</p>
          <p className="text-sm text-gray-600">Memes</p>
        </div>
        
        <div className="bg-white rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-green-600">{profile.wins}</p>
          <p className="text-sm text-gray-600">Wins</p>
        </div>
        
        <div className="bg-white rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-orange-600">{profile.topThreeFinishes}</p>
          <p className="text-sm text-gray-600">Top 3</p>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4">
          <p className="text-sm text-gray-600 mb-1">Prediction Accuracy</p>
          <p className="text-2xl font-bold text-purple-600">
            {profile.totalPredictions > 0
              ? `${Math.round((profile.correctPredictions / profile.totalPredictions) * 100)}%`
              : 'N/A'}
          </p>
          <p className="text-xs text-gray-500">
            {profile.correctPredictions}/{profile.totalPredictions} correct
          </p>
        </div>
        
        <div className="bg-white rounded-xl p-4">
          <p className="text-sm text-gray-600 mb-1">Votes Cast</p>
          <p className="text-2xl font-bold text-blue-600">{profile.votesGiven}</p>
          <p className="text-xs text-gray-500">
            {(profile.votesGiven / Math.max(1, profile.battlesPlayed)).toFixed(1)} per battle
          </p>
        </div>
      </div>

      {/* Achievements */}
      {profile.achievements.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-semibold text-gray-700 mb-3">🏅 Achievements</p>
          <div className="flex flex-wrap gap-2">
            {profile.achievements.map((achievement) => (
              <span
                key={achievement}
                className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium"
              >
                {achievement.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};
