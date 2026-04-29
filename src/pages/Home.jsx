import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [authStatus, setAuthStatus] = useState(false);

  useEffect(() => {
    // Check if we just returned from auth
    const params = new URLSearchParams(location.search);
    if (params.get('auth') === 'success') {
      setAuthStatus(true);
    }

    // Check backend status with cache-busting
    fetch(`http://localhost:3001/api/auth-status?t=${Date.now()}`)
      .then(r => r.json())
      .then(data => {
        console.log('[AUTH] Status verificado:', data.authenticated);
        setAuthStatus(data.authenticated);
      })
      .catch((err) => {
        console.error('[AUTH] Erro ao verificar status:', err);
        setAuthStatus(false);
      });
  }, [location]);

  const handleSpotifyLogin = () => {
    window.location.href = 'http://localhost:3001/login';
  };

  return (
    <div className="page home-page container">
      <div className="home-logo animate-scale-in">
        <div className="logo-icon">🎵</div>
        <h1 className="gradient-text">Trivia Musical</h1>
        <p>Desafio musical com as suas playlists do Spotify!</p>
      </div>

      <div className="home-actions animate-slide-up delay-2">
        {!authStatus ? (
          <button
            className="btn btn-primary btn-lg btn-full"
            style={{ backgroundColor: '#1DB954', borderColor: '#1DB954' }}
            onClick={handleSpotifyLogin}
          >
            🟢 Conectar com Spotify
          </button>
        ) : (
          <>
            <button
              className="btn btn-primary btn-lg btn-full"
              onClick={() => navigate('/playlist')}
              id="btn-new-game"
            >
              🎶 Nova Partida
            </button>
            <button
              className="btn btn-secondary btn-full"
              onClick={() => navigate('/playlist')}
            >
              ⚡ Escolher Outra Playlist
            </button>
          </>
        )}
      </div>

      <div className="home-footer animate-fade-in delay-4">
        {authStatus ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <p style={{ color: '#1DB954' }}>✅ Conectado ao Spotify</p>
            <button 
              onClick={() => {
                fetch('http://localhost:3001/api/logout').then(() => setAuthStatus(false));
              }}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              (Sair / Trocar Conta)
            </button>
          </div>
        ) : (
          <p>Conecte seu Spotify para carregar suas músicas sem erros.</p>
        )}
      </div>
    </div>
  );
}
