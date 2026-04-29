// ===================================
// 🎵 TRIVIA MUSICAL — Lyrics Service
// ===================================

import { CONFIG } from '../config';

/**
 * Fetch lyrics for a single track by its Spotify track ID.
 * Uses the spotify-lyrics-api (self-hosted or proxy).
 * Returns the full lyrics as a string.
 */
export async function fetchLyrics(trackId) {
  // 1. Verificar cache local primeiro
  const localCache = JSON.parse(localStorage.getItem('LYRICS_CACHE') || '{}');
  if (localCache[trackId]) {
    console.log(`[LYRICS] Recuperada do cache local: ${trackId}`);
    return localCache[trackId];
  }

  console.log(`[LYRICS] Buscando do servidor: ${trackId}`);
  try {
    const response = await fetch(`/api/lyrics?trackid=${trackId}`);
    
    if (!response.ok) return null;

    const data = await response.json();
    if (data.error || !data.lines) return null;

    const lyricsText = data.lines
      .map((line) => line.words)
      .filter((words) => words && words !== '♪' && words.trim() !== '')
      .join('\n');
    
    // 2. Salvar no cache local para futuras partidas
    if (lyricsText) {
      localCache[trackId] = lyricsText;
      localStorage.setItem('LYRICS_CACHE', JSON.stringify(localCache));
    }

    return lyricsText || null;
  } catch (err) {
    console.warn(`Erro ao buscar letra para ${trackId}:`, err);
    return null;
  }
}

/**
 * Fetch lyrics for multiple tracks with rate limiting.
 * Returns a map of trackId -> lyrics string.
 * Calls onProgress(completed, total) after each track.
 */
export async function fetchAllLyrics(tracks, onProgress) {
  const lyricsMap = {};
  const total = tracks.length;

  for (let i = 0; i < total; i++) {
    const track = tracks[i];
    const lyrics = await fetchLyrics(track.id);

    if (lyrics && lyrics.length > 50) {
      // Only keep tracks with substantial lyrics
      lyricsMap[track.id] = lyrics;
    }

    if (onProgress) {
      onProgress(i + 1, total);
    }

    // Small delay to avoid rate limiting
    if (i < total - 1) {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  return lyricsMap;
}

/**
 * Get tracks that have lyrics available
 */
export function getTracksWithLyrics(tracks, lyricsMap) {
  return tracks.filter((track) => lyricsMap[track.id]);
}
