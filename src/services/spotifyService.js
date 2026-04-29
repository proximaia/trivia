// ===================================
// 🎵 TRIVIA MUSICAL — Spotify Service
// ===================================

/**
 * Parse Spotify playlist URL and extract the playlist ID
 * Supports formats:
 *   https://open.spotify.com/playlist/37i9dQZF1...
 *   https://open.spotify.com/playlist/37i9dQZF1...?si=abc
 *   spotify:playlist:37i9dQZF1...
 */
export function parsePlaylistUrl(url) {
  if (!url) return null;

  // Handle spotify:playlist:ID format
  const uriMatch = url.match(/spotify:playlist:([a-zA-Z0-9]+)/);
  if (uriMatch) return uriMatch[1];

  // Handle URL format
  const urlMatch = url.match(/playlist\/([a-zA-Z0-9]+)/);
  if (urlMatch) return urlMatch[1];

  return null;
}

/**
 * Fetch playlist details via backend proxy
 */
export async function fetchPlaylistDetails(playlistId) {
  const response = await fetch(`/api/playlist/${playlistId}`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || 'Playlist não encontrada. Verifique o link e tente novamente.');
  }

  return await response.json();
}

/**
 * Fetch all tracks from a Spotify playlist via backend proxy
 */
export async function fetchPlaylistTracks(playlistId) {
  const response = await fetch(`/api/playlist/${playlistId}/tracks`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || 'Erro ao buscar músicas da playlist.');
  }

  const data = await response.json();
  return data.tracks;
}
