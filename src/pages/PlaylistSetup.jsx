import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import LoadingScreen from '../components/LoadingScreen';
import { fetchPlaylistTracks } from '../services/spotifyService';
import { fetchAllLyrics } from '../services/lyricsService';
import { generateGameQuestions } from '../services/geminiService';
import { saveToStorage } from '../utils/storage';

export default function PlaylistSetup() {
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState('Carregando suas playlists...');
  const [error, setError] = useState('');
  
  // Game Config State
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [playerCount, setPlayerCount] = useState(2);
  const [roundsPerPlayer, setRoundsPerPlayer] = useState(3);
  const [playerNames, setPlayerNames] = useState(['Jogador 1', 'Jogador 2']);

  useEffect(() => {
    loadUserPlaylists();
  }, []);

  const handlePlayerCountChange = (val) => {
    const count = parseInt(val);
    setPlayerCount(count);
    // Ajusta o array de nomes mantendo os que já foram digitados
    setPlayerNames(prev => {
      const newNames = [...prev];
      if (count > prev.length) {
        for (let i = prev.length; i < count; i++) {
          newNames.push(`Jogador ${i + 1}`);
        }
      } else {
        return newNames.slice(0, count);
      }
      return newNames;
    });
  };

  const handleNameChange = (index, name) => {
    const newNames = [...playerNames];
    newNames[index] = name;
    setPlayerNames(newNames);
  };

  const loadUserPlaylists = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3001/api/me/playlists');
      const data = await response.json();
      if (data.error) throw new Error(data.message);
      setPlaylists(data.playlists || []);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      console.error('Load playlists error:', err);
      if (err.message === 'USUARIO_NAO_AUTENTICADO' || err.message === 'The access token expired') {
        setError('Sua sessão expirou ou você não está conectado. Por favor, reconecte seu Spotify.');
      } else {
        setError(err.message || 'Não foi possível carregar as playlists.');
      }
    }
  };

  const handleStartGame = async () => {
    if (!selectedPlaylist) return;

    setLoading(true);
    setLoadingMsg(`Preparando o jogo...`);
    setError('');

    try {
      setLoadingMsg('Buscando músicas no Spotify...');
      const tracks = await fetchPlaylistTracks(selectedPlaylist.id);
      
      const existingCache = JSON.parse(localStorage.getItem('LYRICS_CACHE') || '{}');
      
      setLoadingMsg('Buscando letras...');
      const lyricsMap = await fetchAllLyrics(tracks, (current, total) => {
        setLoadingMsg(`Baixando letras: ${current}/${total}`);
      });

      const finalLyricsMap = { ...existingCache, ...lyricsMap };

      // Criar jogadores com nomes customizados
      const players = playerNames.map((name, i) => ({
        id: i + 1,
        name: name || `Jogador ${i + 1}`,
        score: 0,
        history: [],
        theme: {
          bg: `var(--accent-${['cyan', 'pink', 'purple', 'orange'][i % 4]})`,
          emoji: ['🤴', '👸', '🕺', '💃'][i % 4]
        }
      }));

      const rounds = parseInt(roundsPerPlayer);
      const totalQuestions = players.length * rounds;

      setLoadingMsg('Gerando desafios com IA...');
      const questions = await generateGameQuestions(
        tracks,
        finalLyricsMap,
        totalQuestions,
        (msg) => setLoadingMsg(msg)
      );

      saveToStorage('PLAYLIST', selectedPlaylist);
      saveToStorage('SONGS', tracks);
      saveToStorage('LYRICS', finalLyricsMap);
      saveToStorage('PLAYERS', players);
      saveToStorage('GAME_QUESTIONS', questions);
      saveToStorage('GAME_CONFIG', {
        roundsPerPlayer: rounds,
        totalQuestions: totalQuestions
      });

      navigate('/game');
    } catch (err) {
      console.error('Erro no Setup:', err);
      setLoading(false);
      setError(err.message || 'Erro ao preparar o jogo. Considere uma playlist com mais músicas conhecidas.');
    }
  };

  if (loading) {
    return <LoadingScreen title="Preparando Tudo" message={loadingMsg} />;
  }

  return (
    <div className="page playlist-setup">
      <Header title={selectedPlaylist ? "Configurar Partida" : "Suas Playlists"} />

      <div className="container">
        {!selectedPlaylist ? (
          <>
            <div className="playlist-hero">
              <span className="hero-emoji">💿</span>
              <h2 className="gradient-text">Escolha uma Playlist</h2>
              <p>Selecione a trilha sonora para o seu desafio</p>
            </div>

            <div className="playlists-grid" style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', 
              gap: '1.5rem',
              paddingBottom: '2rem'
            }}>
              {playlists.map(p => (
                <div 
                  key={p.id} 
                  className="glass-card playlist-item animate-scale-in"
                  style={{ cursor: 'pointer', padding: '0.8rem', transition: 'transform 0.2s' }}
                  onClick={() => setSelectedPlaylist(p)}
                >
                  <div className="playlist-cover" style={{ aspectRatio: '1/1', borderRadius: '8px', overflow: 'hidden', marginBottom: '0.8rem', background: '#282828' }}>
                    {p.imageUrl ? <img src={p.imageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '2rem' }}>🎵</div>}
                  </div>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '0.3rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.totalTracks} músicas</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="animate-slide-up" style={{ maxWidth: '500px', margin: '0 auto', width: '100%' }}>
             <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', marginBottom: '2rem' }}>
                <img src={selectedPlaylist.imageUrl} style={{ width: '120px', height: '120px', borderRadius: '12px', marginBottom: '1rem', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }} />
                <h3>{selectedPlaylist.name}</h3>
                <p style={{ color: 'var(--text-muted)' }}>{selectedPlaylist.totalTracks} músicas</p>
             </div>

             <div className="glass-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="input-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Quantos Jogadores?</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="8" 
                    value={playerCount} 
                    onChange={(e) => handlePlayerCountChange(e.target.value)}
                    style={{ width: '100%', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', fontSize: '1.1rem' }}
                  />
                </div>

                <div className="players-config" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <label style={{ color: 'var(--text-secondary)' }}>Nomes dos Jogadores:</label>
                  {playerNames.map((name, idx) => (
                    <input
                      key={idx}
                      type="text"
                      placeholder={`Nome do Jogador ${idx + 1}`}
                      value={name}
                      onChange={(e) => handleNameChange(idx, e.target.value)}
                      style={{ padding: '0.8rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white' }}
                    />
                  ))}
                </div>

                <div className="input-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Rodadas por Jogador?</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="10" 
                    value={roundsPerPlayer} 
                    onChange={(e) => setRoundsPerPlayer(e.target.value)}
                    style={{ width: '100%', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'white', fontSize: '1.1rem' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSelectedPlaylist(null)}>Voltar</button>
                  <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleStartGame}>INICIAR JOGO 🚀</button>
                </div>
             </div>
          </div>
        )}

        {error && (
          <div className="glass-card" style={{ color: 'var(--accent-red)', padding: '2rem', marginTop: '1rem', textAlign: 'center' }}>
            <p style={{ marginBottom: '1rem' }}>⚠️ {error}</p>
            <button className="btn btn-secondary" onClick={() => navigate('/')}>
              Voltar ao Início e Reconectar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
