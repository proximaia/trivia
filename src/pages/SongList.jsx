import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import LoadingScreen from '../components/LoadingScreen';
import { fetchAllLyrics, getTracksWithLyrics } from '../services/lyricsService';
import { loadFromStorage, saveToStorage } from '../utils/storage';

export default function SongList() {
  const navigate = useNavigate();
  const [songs, setSongs] = useState([]);
  const [lyricsMap, setLyricsMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [lyricsLoaded, setLyricsLoaded] = useState(false);

  useEffect(() => {
    const savedSongs = loadFromStorage('SONGS');
    if (savedSongs) {
      setSongs(savedSongs);
      const savedLyrics = loadFromStorage('LYRICS');
      if (savedLyrics && Object.keys(savedLyrics).length > 0) {
        setLyricsMap(savedLyrics);
        setLyricsLoaded(true);
      } else {
        setLyricsMap({});
        setLyricsLoaded(false);
      }
    } else {
      navigate('/playlist');
    }
  }, [navigate]);

  const handleLoadLyrics = async () => {
    setLoading(true);
    setLoadingMsg('Buscando letras das músicas...');

    try {
      const lyrics = await fetchAllLyrics(songs, (completed, total) => {
        setProgress((completed / total) * 100);
        setLoadingMsg(`Buscando letras... ${completed}/${total}`);
      });

      setLyricsMap(lyrics);
      saveToStorage('LYRICS', lyrics);
      setLyricsLoaded(true);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      console.error('Failed to load lyrics:', err);
    }
  };

  const handleContinue = () => {
    navigate('/players');
  };

  const tracksWithLyrics = getTracksWithLyrics(songs, lyricsMap);

  if (loading) {
    return <LoadingScreen title="Buscando Letras" message={loadingMsg} progress={progress} />;
  }

  return (
    <div className="page song-list-page">
      <Header title="Músicas" />

      <div className="container">
        <div className="song-list-header" style={{ marginBottom: 'var(--space-md)' }}>
          <h2 className="gradient-text" style={{ fontSize: '1.5rem' }}>Playlist</h2>
          <span className="song-count">
            {lyricsLoaded
              ? `${tracksWithLyrics.length}/${songs.length} com letra`
              : `${songs.length} músicas`}
          </span>
        </div>

        {!lyricsLoaded && (
          <div className="glass-card" style={{ textAlign: 'center', marginBottom: 'var(--space-lg)' }}>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
              Precisamos buscar as letras das músicas para gerar as perguntas
            </p>
            <button className="btn btn-accent btn-full" onClick={handleLoadLyrics} id="btn-load-lyrics">
              🎤 Buscar Letras
            </button>
          </div>
        )}

        {lyricsLoaded && (
          <div style={{ marginBottom: 'var(--space-lg)' }}>
            <div
              className="glass-card"
              style={{
                textAlign: 'center',
                background: 'rgba(6, 214, 160, 0.05)',
                borderColor: 'rgba(6, 214, 160, 0.2)',
              }}
            >
              <p style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                ✅ {tracksWithLyrics.length} músicas com letras prontas!
              </p>
              <button
                className="btn btn-success btn-full"
                onClick={handleContinue}
                disabled={tracksWithLyrics.length < 3}
                style={{ marginTop: 'var(--space-md)' }}
                id="btn-continue-to-players"
              >
                👥 Configurar Jogadores
              </button>
              {tracksWithLyrics.length < 3 && (
                <p style={{ color: 'var(--accent-orange)', fontSize: '0.8rem', marginTop: 'var(--space-sm)' }}>
                  Mínimo de 3 músicas com letras necessário
                </p>
              )}
            </div>
          </div>
        )}

        <div className="songs-grid">
          {songs.map((song, index) => {
            const hasLyrics = lyricsMap[song.id];
            return (
              <div
                key={song.id}
                className="song-item animate-slide-up"
                style={{ animationDelay: `${Math.min(index * 0.03, 0.5)}s`, animationFillMode: 'both' }}
              >
                <div className="song-number">{index + 1}</div>
                <div className="song-info">
                  <div className="song-title">{song.name}</div>
                  <div className="song-artist">{song.artist}</div>
                </div>
                <div className={`song-status ${!lyricsLoaded && loading ? 'loading' : ''}`}>
                  {lyricsLoaded ? (hasLyrics ? '✅' : '❌') : '🎵'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
