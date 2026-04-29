import React from 'react';

export default function ScoreBar({ players, currentPlayerIndex }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="score-bar">
      {sorted.map((player) => (
        <div
          key={player.id}
          className={`score-chip ${player.id === currentPlayerIndex ? 'active' : ''}`}
        >
          <span className="chip-avatar">{player.theme.emoji}</span>
          <span className="chip-name">{player.name}</span>
          <span className="chip-score">{player.score}</span>
        </div>
      ))}
    </div>
  );
}
