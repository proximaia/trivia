// ===================================
// 🎵 TRIVIA MUSICAL — Game Logic
// ===================================

import { CONFIG, PLAYER_THEMES } from '../config';

/**
 * Create players array from names
 */
export function createPlayers(names) {
  return names.map((name, index) => ({
    id: index,
    name: name.trim(),
    score: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    streak: 0,
    bestStreak: 0,
    theme: PLAYER_THEMES[index % PLAYER_THEMES.length],
  }));
}

/**
 * Calculate score based on correctness and time remaining
 */
export function calculateScore(isCorrect, timeLeft, totalTime) {
  if (!isCorrect) return 0;

  const basePoints = CONFIG.POINTS_CORRECT;
  const timeRatio = timeLeft / totalTime;
  const speedBonus = Math.round(CONFIG.POINTS_SPEED_BONUS_MAX * timeRatio);

  return basePoints + speedBonus;
}

/**
 * Update player score after answering
 */
export function updatePlayerScore(players, playerIndex, isCorrect, points) {
  const updated = [...players];
  const player = { ...updated[playerIndex] };

  if (isCorrect) {
    player.score += points;
    player.correctAnswers += 1;
    player.streak += 1;
    if (player.streak > player.bestStreak) {
      player.bestStreak = player.streak;
    }
  } else {
    player.wrongAnswers += 1;
    player.streak = 0;
  }

  updated[playerIndex] = player;
  return updated;
}

/**
 * Get players sorted by score (descending)
 */
export function getRanking(players) {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers;
    return b.bestStreak - a.bestStreak;
  });
}

/**
 * Get the next player in rotation
 */
export function getNextPlayerIndex(currentIndex, totalPlayers) {
  return (currentIndex + 1) % totalPlayers;
}

/**
 * Calculate total questions needed for all players
 */
export function getTotalQuestions(numPlayers, roundsPerPlayer = CONFIG.QUESTIONS_PER_PLAYER) {
  return numPlayers * roundsPerPlayer;
}

/**
 * Get current round info
 */
export function getRoundInfo(questionIndex, numPlayers, totalQuestions) {
  const round = Math.floor(questionIndex / numPlayers) + 1;
  const totalRounds = Math.ceil(totalQuestions / numPlayers);
  const playerTurn = questionIndex % numPlayers;
  return { round, totalRounds, playerTurn };
}

/**
 * Shuffle array (Fisher-Yates)
 */
export function shuffleArray(arr) {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Pick N random items from array
 */
export function pickRandom(arr, n) {
  return shuffleArray(arr).slice(0, Math.min(n, arr.length));
}
