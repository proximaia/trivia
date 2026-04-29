// ===================================
// 🎵 TRIVIA MUSICAL — Storage Utils
// ===================================

const STORAGE_KEYS = {
  PLAYLIST: 'trivia_playlist',
  SONGS: 'trivia_songs',
  LYRICS: 'trivia_lyrics',
  PLAYERS: 'trivia_players',
  GAME_STATE: 'trivia_game_state',
  QUESTIONS: 'trivia_questions',
  HISTORY: 'trivia_history',
};

export function saveToStorage(key, data) {
  try {
    localStorage.setItem(STORAGE_KEYS[key] || key, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save to storage:', e);
  }
}

export function loadFromStorage(key) {
  try {
    const data = localStorage.getItem(STORAGE_KEYS[key] || key);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.warn('Failed to load from storage:', e);
    return null;
  }
}

export function clearStorage(key) {
  if (key) {
    localStorage.removeItem(STORAGE_KEYS[key] || key);
  }
}

export function clearAllGameData() {
  Object.values(STORAGE_KEYS).forEach((k) => {
    localStorage.removeItem(k);
  });
}

export function saveGameToHistory(gameData) {
  const history = loadFromStorage('HISTORY') || [];
  history.unshift({
    ...gameData,
    timestamp: Date.now(),
  });
  // Keep last 20 games
  saveToStorage('HISTORY', history.slice(0, 20));
}
