// Meme Prophet - TypeScript Type Definitions

export type BattleStatus = 'prediction' | 'creation' | 'voting' | 'completed';
export type VoteType = 'funny' | 'quality' | 'savage';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export interface Image {
  id: number;
  url: string;
  description: string;
}

export interface BattleState {
  id: number;
  status: BattleStatus;
  phase: string;
  timeRemaining: number; // seconds
  images: Image[];
  participants: number;
}

export interface Meme {
  id: number;
  userId: string;
  username: string;
  subreddit: string;
  imageId: number;
  imageUrl: string;
  topText: string;
  bottomText: string;
  votesFunny: number;
  votesQuality: number;
  votesSavage: number;
  totalScore: number;
  rank: number;
  isWinner: boolean;
  moderationStatus: ModerationStatus;
  createdAt: Date;
}

export interface UserPrediction {
  imageId: number;
  timestamp: number;
}

export interface UserVotes {
  [memeId: number]: VoteType[];
}
