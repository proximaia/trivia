import React from 'react';

export default function LoadingScreen({ title, message, progress }) {
  return (
    <div className="loading-screen">
      <div className="loading-spinner"></div>
      <h3>{title || 'Carregando...'}</h3>
      {message && <p>{message}</p>}
      {progress !== undefined && (
        <div style={{ width: '80%', maxWidth: '280px' }}>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <p style={{ marginTop: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {Math.round(progress)}%
          </p>
        </div>
      )}
    </div>
  );
}
