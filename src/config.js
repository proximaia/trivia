// ===================================
// 🎵 TRIVIA MUSICAL — Configuration
// ===================================

// API Configuration
// Replace these placeholder values with your actual API keys
export const CONFIG = {
  // Spotify API credentials
  // Get yours at: https://developer.spotify.com/dashboard
  SPOTIFY_CLIENT_ID: 'da429195d9db48febb08ca2871230447',
  SPOTIFY_CLIENT_SECRET: '4f436e51522149f88243eae319926cc4',

  // Spotify SP_DC cookie for lyrics API
  // Extract from browser: open.spotify.com > DevTools > Application > Cookies > sp_dc
  SP_DC: 'AQBRoYUp37pH9p7AOBXixhuRTUFjlXj9YN4tp5_XfXpBYHPOaWpy2DNGGnylpNgRanjRP5IzoXmoKPXmk64ObsqZttogUT06hOx7Bz8_WjFmbyQQGSOjGbVtPhQivdDAY59v7XGHN6eimvNinLTboM1fnder74N8nDy8nif6VICa-AKDxMPtPZYTuzCyqYWyVANTRL2XLgieUZW2H6hWPEwJGyYE0MjXCM_ctu8i4FAOV67B10dPU3HP02I9TAYQEwR0rzl9kPh4hwE',

  // Google Gemini API key
  // Get yours at: https://aistudio.google.com/
  GEMINI_API_KEY: 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw',

  // Lyrics API base URL (self-hosted or public instance)
  LYRICS_API_URL: '/api/lyrics',

  // Game settings
  QUESTIONS_PER_PLAYER: 5,
  TIMER_SECONDS: 30,
  POINTS_CORRECT: 10,
  POINTS_SPEED_BONUS_MAX: 5,
  MAX_PLAYERS: 6,
};

// Player colors & avatars
export const PLAYER_THEMES = [
  { color: 'color-0', emoji: '🎸', bg: 'rgba(139, 92, 246, 0.2)', accent: '#8b5cf6' },
  { color: 'color-1', emoji: '🎹', bg: 'rgba(6, 214, 160, 0.2)', accent: '#06d6a0' },
  { color: 'color-2', emoji: '🥁', bg: 'rgba(236, 72, 153, 0.2)', accent: '#ec4899' },
  { color: 'color-3', emoji: '🎺', bg: 'rgba(245, 158, 11, 0.2)', accent: '#f59e0b' },
  { color: 'color-4', emoji: '🎷', bg: 'rgba(59, 130, 246, 0.2)', accent: '#3b82f6' },
  { color: 'color-5', emoji: '🎻', bg: 'rgba(239, 68, 68, 0.2)', accent: '#ef4444' },
];
