import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { Image } from '../../shared/types';

interface Props {
  images: Image[];
  timeRemaining: number;
  onPredict: (imageId: number) => void;
  userPrediction: number | null;
}

export const PredictionPhase = ({ images, timeRemaining, onPredict, userPrediction }: Props) => {
  const [selected, setSelected] = useState<number | null>(userPrediction);

  useEffect(() => {
    if (userPrediction !== null) {
      console.log('[PredictionPhase] Setting locked prediction:', userPrediction);
    }
    setSelected(userPrediction);
  }, [userPrediction]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = () => {
    if (selected !== null) {
      onPredict(selected);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-4xl font-bold text-gray-900 mb-2">🎯 Meme Prophet</h1>
        <p className="text-xl text-gray-600">Which image will make the BEST meme?</p>
      </motion.div>

      {/* Timer */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="bg-white rounded-full px-6 py-3 shadow-lg mb-8"
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">⏱️</span>
          <span className="text-2xl font-mono font-bold text-red-600">{formatTime(timeRemaining)}</span>
        </div>
      </motion.div>

      {/* Images Grid */}
      <div className="grid grid-cols-2 gap-4 max-w-4xl w-full mb-8">
        {images.map((image, index) => (
          <motion.div
            key={image.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => !userPrediction && timeRemaining > 0 && setSelected(image.id)}
            className={`
              relative rounded-xl overflow-hidden transition-all
              ${selected === image.id ? 'ring-4 ring-blue-500 scale-105' : 'ring-2 ring-gray-200'}
              ${userPrediction || timeRemaining === 0 ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:scale-102 hover:shadow-xl'}
            `}
          >
            <div className="aspect-square bg-white p-4">
              <img
                src={image.url}
                alt={image.description}
                className="w-full h-full object-contain"
                onError={(e) => {
                  console.error('Image failed to load:', image.url, image.description);
                  e.currentTarget.style.border = '2px solid red';
                }}
                onLoad={() => console.log('Image loaded:', image.url)}
              />
            </div>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
              <p className="text-white font-medium text-center">{image.description}</p>
            </div>
            {selected === image.id && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-2 right-2 bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center"
              >
                ✓
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Submit Button */}
      {!userPrediction ? (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: timeRemaining > 0 && selected !== null ? 1.05 : 1 }}
          whileTap={{ scale: timeRemaining > 0 && selected !== null ? 0.95 : 1 }}
          onClick={handleSubmit}
          disabled={selected === null || timeRemaining === 0}
          className={`
            px-8 py-4 rounded-full text-xl font-bold transition-all
            ${
              selected === null || timeRemaining === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg hover:shadow-xl'
            }
          `}
        >
          {timeRemaining === 0 ? 'Time\'s up!' : selected === null ? 'Select an image' : 'Lock In Prediction 🔒'}
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-green-100 border-2 border-green-500 rounded-xl px-6 py-4 text-center"
        >
          <p className="text-green-800 font-bold text-lg mb-2">
            ✅ Prediction locked! Waiting for creation phase...
          </p>
          <p className="text-green-700 text-sm">
            🔔 You'll get notified when creation starts
          </p>
        </motion.div>
      )}

      {/* Info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-8 text-center text-gray-600"
      >
        <p className="text-sm">
          💡 Tip: Choose the image YOU think will create the funniest memes!
        </p>
        <p className="text-xs mt-2">
          Correct predictions earn bonus XP
        </p>
      </motion.div>
    </div>
  );
};
