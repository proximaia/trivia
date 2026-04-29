import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Header({ title, showBack = true }) {
  const navigate = useNavigate();

  return (
    <header className="app-header container">
      {showBack && (
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Voltar">
          ←
        </button>
      )}
      <span className="header-title">{title}</span>
    </header>
  );
}
