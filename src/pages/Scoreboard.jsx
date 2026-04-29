import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadFromStorage, clearAllGameData } from '../utils/storage';
import { getRanking } from '../utils/gameLogic';
import confetti from 'canvas-confetti';

export default function Scoreboard() {
  const navigate = useNavigate();
  const players = loadFromStorage('PLAYERS') || [];
  const ranking = useMemo(() => getRanking(players), [players]);

  useEffect(() => {
    // Trigger confetti on mount
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#8b5cf6', '#06d6a0', '#ec4899'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#8b5cf6', '#06d6a0', '#ec4899'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  }, []);

  const handlePlayAgain = () => {
    // Mantém a playlist e os jogadores, mas reseta scores e vai para o setup
    const savedPlayers = loadFromStorage('PLAYERS') || [];
    const resetPlayers = savedPlayers.map(p => ({ ...p, score: 0, history: [], correctAnswers: 0, wrongAnswers: 0, streak: 0, bestStreak: 0 }));
    saveToStorage('PLAYERS', resetPlayers);
    navigate('/playlist');
  };

  const handleNewPlaylist = () => {
    clearAllGameData();
    navigate('/playlist');
  };

  const handleHome = () => {
    clearAllGameData();
    navigate('/');
  };

  // Build podium (up to 3 players)
  const podiumPlayers = ranking.slice(0, 3);
  // Remaining players
  const otherPlayers = ranking.slice(3);

  return (
    <div className="page scoreboard-page">
      <div className="container">
        <div className="scoreboard-title">
          <span className="trophy-emoji">🏆</span>
          <h1 className="gradient-text-warm">Resultado Final!</h1>
        </div>

        {/* Podium */}
        {podiumPlayers.length > 1 ? (
          <div className="podium">
            {/* 2nd place */}
            {podiumPlayers[1] && (
              <div className="podium-place second animate-slide-up delay-2">
                <div className="podium-avatar" style={{ background: podiumPlayers[1].theme.bg }}>
                  {podiumPlayers[1].theme.emoji}
                </div>
                <div className="podium-name">{podiumPlayers[1].name}</div>
                <div className="podium-score">{podiumPlayers[1].score} pts</div>
                <div className="podium-block">2</div>
              </div>
            )}

            {/* 1st place */}
            <div className="podium-place first animate-slide-up delay-1">
              <div className="podium-avatar" style={{ background: podiumPlayers[0].theme.bg }}>
                {podiumPlayers[0].theme.emoji}
              </div>
              <div className="podium-name">{podiumPlayers[0].name}</div>
              <div className="podium-score">{podiumPlayers[0].score} pts</div>
              <div className="podium-block">1</div>
            </div>

            {/* 3rd place */}
            {podiumPlayers[2] && (
              <div className="podium-place third animate-slide-up delay-3">
                <div className="podium-avatar" style={{ background: podiumPlayers[2].theme.bg }}>
                  {podiumPlayers[2].theme.emoji}
                </div>
                <div className="podium-name">{podiumPlayers[2].name}</div>
                <div className="podium-score">{podiumPlayers[2].score} pts</div>
                <div className="podium-block">3</div>
              </div>
            )}
          </div>
        ) : (
          /* Solo player result */
          <div style={{ padding: 'var(--space-2xl) 0', animation: 'bounceIn 0.6s ease-out' }}>
            <div style={{ fontSize: '5rem', marginBottom: 'var(--space-md)' }}>
              {podiumPlayers[0]?.theme.emoji}
            </div>
            <h2>{podiumPlayers[0]?.name}</h2>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-cyan)', marginTop: 'var(--space-sm)' }}>
              {podiumPlayers[0]?.score} pontos
            </div>
          </div>
        )}

        {/* Full ranking (if more than 3 players) */}
        {ranking.length > 0 && (
          <div className="full-ranking">
            <h3>Ranking Completo</h3>
            <div className="ranking-list">
              {ranking.map((player, index) => (
                <div
                  key={player.id}
                  className="ranking-item animate-slide-up"
                  style={{ animationDelay: `${index * 0.1 + 0.3}s`, animationFillMode: 'both' }}
                >
                  <div className="rank-number">{index + 1}º</div>
                  <div className="rank-avatar">{player.theme.emoji}</div>
                  <div className="rank-name">{player.name}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div className="rank-score">{player.score} pts</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {player.correctAnswers}✅ {player.wrongAnswers}❌
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="glass-card" style={{ marginTop: 'var(--space-xl)', textAlign: 'center' }}>
          <h3 style={{ marginBottom: 'var(--space-md)', fontSize: '1rem', color: 'var(--text-secondary)' }}>
            📊 Estatísticas
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-md)' }}>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-purple)' }}>
                {ranking.reduce((sum, p) => sum + p.correctAnswers, 0)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Acertos</div>
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                {ranking.reduce((sum, p) => sum + p.score, 0)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pontos Total</div>
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-magenta)' }}>
                {Math.max(...ranking.map((p) => p.bestStreak))}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Melhor Sequência</div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', marginTop: 'var(--space-xl)' }}>
          <button className="btn btn-primary btn-lg btn-full" onClick={handlePlayAgain} id="btn-play-again">
            🔄 Jogar Novamente
          </button>
          <button className="btn btn-secondary btn-full" onClick={handleNewPlaylist} id="btn-new-playlist">
            🎵 Nova Playlist
          </button>
          <button className="btn btn-secondary btn-full" onClick={handleHome} id="btn-home">
            🏠 Menu Inicial
          </button>
        </div>
      </div>
    </div>
  );
}
