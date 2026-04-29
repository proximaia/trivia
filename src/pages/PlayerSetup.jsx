import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { CONFIG, PLAYER_THEMES } from '../config';
import { createPlayers } from '../utils/gameLogic';
import { saveToStorage } from '../utils/storage';

export default function PlayerSetup() {
  const navigate = useNavigate();
  const [playerCount, setPlayerCount] = useState(2);
  const [names, setNames] = useState(Array(CONFIG.MAX_PLAYERS).fill(''));

  const handleNameChange = (index, value) => {
    const updated = [...names];
    updated[index] = value;
    setNames(updated);
  };

  const activeNames = names.slice(0, playerCount);
  const allNamed = activeNames.every((n) => n.trim().length > 0);

  const handleStart = () => {
    const players = createPlayers(activeNames);
    saveToStorage('PLAYERS', players);
    navigate('/game');
  };

  return (
    <div className="page player-setup">
      <Header title="Jogadores" />

      <div className="container">
        <div className="player-count-selector animate-scale-in">
          <h3>Quantos jogadores?</h3>
          <div className="count-buttons">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                className={`count-btn ${playerCount === n ? 'active' : ''}`}
                onClick={() => setPlayerCount(n)}
                id={`btn-count-${n}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="player-names">
          {Array.from({ length: playerCount }).map((_, index) => (
            <div
              key={index}
              className="player-name-input"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <div className={`player-avatar ${PLAYER_THEMES[index].color}`}>
                {PLAYER_THEMES[index].emoji}
              </div>
              <input
                type="text"
                className="input"
                placeholder={`Jogador ${index + 1}`}
                value={names[index]}
                onChange={(e) => handleNameChange(index, e.target.value)}
                maxLength={20}
                id={`input-player-${index}`}
              />
            </div>
          ))}
        </div>

        <div style={{ marginTop: 'var(--space-xl)' }}>
          <div
            className="glass-card"
            style={{ textAlign: 'center', marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}
          >
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              📊 {CONFIG.QUESTIONS_PER_PLAYER} perguntas por jogador = <strong style={{ color: 'var(--accent-cyan)' }}>{CONFIG.QUESTIONS_PER_PLAYER * playerCount} perguntas totais</strong>
            </p>
          </div>

          <button
            className="btn btn-primary btn-lg btn-full"
            onClick={handleStart}
            disabled={!allNamed}
            id="btn-start-game"
          >
            🎮 Iniciar Jogo!
          </button>
        </div>
      </div>
    </div>
  );
}
