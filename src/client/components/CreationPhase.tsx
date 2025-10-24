import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { Image } from '../../shared/types';

interface Props {
  selectedImage: Image;
  timeRemaining: number;
  onSubmit: (topText: string, bottomText: string) => void;
  existingMeme: { topText: string; bottomText: string } | null;
}

export const CreationPhase = ({ selectedImage, timeRemaining, onSubmit, existingMeme }: Props) => {
  const [topText, setTopText] = useState(existingMeme?.topText || '');
  const [bottomText, setBottomText] = useState(existingMeme?.bottomText || '');
  const [submitted, setSubmitted] = useState(!!existingMeme);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = () => {
    if (topText.trim() || bottomText.trim()) {
      onSubmit(topText, bottomText);
      setSubmitted(true);
    }
  };

  const canSubmit = (topText.trim() || bottomText.trim()) && !submitted;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6"
      >
        <h1 className="text-4xl font-bold text-gray-900 mb-2">✏️ Create Your Meme</h1>
        <p className="text-xl text-gray-600">Make it funny, make it memorable!</p>
      </motion.div>

      {/* Timer */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="bg-white rounded-full px-6 py-3 shadow-lg mb-6"
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">⏱️</span>
          <span className="text-2xl font-mono font-bold text-orange-600">
            {formatTime(timeRemaining)}
          </span>
        </div>
      </motion.div>

      {/* Meme Preview */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-2xl p-6 max-w-2xl w-full mb-6"
      >
        <div className="relative">
          {/* Top Text */}
          {topText && (
            <div className="absolute top-4 left-0 right-0 text-center">
              <p className="text-white text-2xl md:text-4xl font-black uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] px-4" style={{ textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}>
                {topText}
              </p>
            </div>
          )}

          {/* Image */}
          <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={selectedImage.url}
              alt={selectedImage.description}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Bottom Text */}
          {bottomText && (
            <div className="absolute bottom-4 left-0 right-0 text-center">
              <p className="text-white text-2xl md:text-4xl font-black uppercase tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] px-4" style={{ textShadow: '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}>
                {bottomText}
              </p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Caption Inputs */}
      {!submitted ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl space-y-4 mb-6"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Top Text (optional)
            </label>
            <input
              type="text"
              value={topText}
              onChange={(e) => setTopText(e.target.value.slice(0, 100))}
              placeholder="Enter top text..."
              maxLength={100}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none text-lg"
            />
            <p className="text-xs text-gray-500 mt-1">{topText.length}/100 characters</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bottom Text (optional)
            </label>
            <input
              type="text"
              value={bottomText}
              onChange={(e) => setBottomText(e.target.value.slice(0, 100))}
              placeholder="Enter bottom text..."
              maxLength={100}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-orange-500 focus:outline-none text-lg"
            />
            <p className="text-xs text-gray-500 mt-1">{bottomText.length}/100 characters</p>
          </div>
        </motion.div>
      ) : null}

      {/* Submit Button */}
      {!submitted ? (
        <motion.button
          whileHover={{ scale: canSubmit ? 1.05 : 1 }}
          whileTap={{ scale: canSubmit ? 0.95 : 1 }}
          onClick={handleSubmit}
          disabled={!canSubmit}
          className={`
            px-8 py-4 rounded-full text-xl font-bold transition-all
            ${
              canSubmit
                ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg hover:shadow-xl'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }
          `}
        >
          {canSubmit ? 'Submit Meme 🚀' : 'Add some text first'}
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-green-100 border-2 border-green-500 rounded-xl px-6 py-4"
        >
          <p className="text-green-800 font-bold text-lg">
            ✅ Meme submitted! Waiting for voting phase...
          </p>
        </motion.div>
      )}

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6 text-center text-gray-600 max-w-xl"
      >
        <p className="text-sm mb-2">💡 Tips for great memes:</p>
        <ul className="text-xs space-y-1">
          <li>• Keep it short and punchy</li>
          <li>• Make it relatable</li>
          <li>• Timing is everything</li>
          <li>• Don't be offensive</li>
        </ul>
      </motion.div>
    </div>
  );
};
