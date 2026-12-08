import type { XpAwardSummary } from '../../utils/progression';

export interface MiniGameProps {
  bestScore: number;
  onComplete: (score: number, xpEarned: number, pointsDelta: number) => XpAwardSummary;
  onBackToHub: () => void;
  onOpenProfile: () => void;
}
