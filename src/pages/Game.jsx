import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Timer from '../components/Timer';
import ScoreBar from '../components/ScoreBar';
import LoadingScreen from '../components/LoadingScreen';
import { generateGameQuestions } from '../services/geminiService';
import { loadFromStorage, saveToStorage, saveGameToHistory } from '../utils/storage';
import {
  calculateScore,
  updatePlayerScore,
  getRoundInfo,
  getTotalQuestions,
} from '../utils/gameLogic';
import { CONFIG } from '../config';

export default function Game() {
  const navigate = useNavigate();
  const [players, setPlayers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(CONFIG.TIMER_SECONDS);
  const [timerPaused, setTimerPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMsg, setLoadingMsg] = useState('Preparando perguntas...');
  const [error, setError] = useState('');
  const timerKey = useRef(0);

  // Load game data
  useEffect(() => {
    function init() {
      const savedPlayers = loadFromStorage('PLAYERS');
      const savedQuestions = loadFromStorage('GAME_QUESTIONS');

      if (!savedPlayers || !savedQuestions || savedQuestions.length === 0) {
        console.warn('Dados do jogo ausentes. Voltando para playlist...');
        navigate('/playlist');
        return;
      }

      setPlayers(savedPlayers);
      setQuestions(savedQuestions);
      setLoading(false);
    }

    init();
  }, [navigate]);

  const totalQuestions = questions.length;
  const roundInfo = getRoundInfo(currentQuestion, players.length, totalQuestions);
  const currentPlayer = players[roundInfo.playerTurn];
  const question = questions[currentQuestion];

  // Track timer value for scoring
  useEffect(() => {
    if (loading || showResult || !question) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, showResult, question, currentQuestion]);

  const handleTimeUp = useCallback(() => {
    if (selectedAnswer !== null || showResult) return;

    setSelectedAnswer(-1); // -1 means time's up
    setTimerPaused(true);
    setShowResult(true);

    // No points for timeout
    const updated = updatePlayerScore(players, roundInfo.playerTurn, false, 0);
    setPlayers(updated);
  }, [selectedAnswer, showResult, players, roundInfo.playerTurn]);

  const handleAnswer = (answerIndex) => {
    if (selectedAnswer !== null || showResult) return;

    const isCorrect = answerIndex === question.correctAnswer;
    const points = calculateScore(isCorrect, timeLeft, CONFIG.TIMER_SECONDS);

    setSelectedAnswer(answerIndex);
    setTimerPaused(true);
    setShowResult(true);

    const updated = updatePlayerScore(players, roundInfo.playerTurn, isCorrect, points);
    setPlayers(updated);
  };

  const handleNext = () => {
    if (currentQuestion + 1 >= totalQuestions) {
      // Game over
      saveToStorage('PLAYERS', players);
      saveGameToHistory({
        players,
        totalQuestions,
        playlist: loadFromStorage('PLAYLIST'),
      });
      navigate('/scoreboard');
      return;
    }

    setCurrentQuestion((prev) => prev + 1);
    setSelectedAnswer(null);
    setShowResult(false);
    setTimerPaused(false);
    setTimeLeft(CONFIG.TIMER_SECONDS);
    timerKey.current += 1;
  };

  if (loading) {
    return <LoadingScreen title="Gerando Perguntas" message={loadingMsg} />;
  }

  if (error) {
    return (
      <div className="page container" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 'var(--space-lg)' }}>
        <span style={{ fontSize: '4rem' }}>😵</span>
        <h2>Ops!</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button className="btn btn-primary" onClick={() => navigate('/playlist')}>
          Tentar Novamente
        </button>
      </div>
    );
  }

  if (!question) return null;

  const isCorrect = selectedAnswer === question.correctAnswer;
  const optionLetters = ['A', 'B', 'C', 'D'];

  return (
    <div className="page game-page">
      <div className="container">
        {/* Top bar */}
        <div className="game-top-bar">
          <div className="round-info">
            Rodada <strong>{roundInfo.round}</strong>/{roundInfo.totalRounds}
          </div>
          <div className="round-info">
            <strong>{currentQuestion + 1}</strong>/{totalQuestions}
          </div>
        </div>

        {/* Score bar */}
        <ScoreBar players={players} currentPlayerIndex={roundInfo.playerTurn} />

        {/* Current player */}
        <div className="current-player-bar">
          <div
            className="cpb-avatar"
            style={{ background: currentPlayer.theme.bg }}
          >
            {currentPlayer.theme.emoji}
          </div>
          <div className="cpb-info">
            <div className="cpb-name">Vez de {currentPlayer.name}</div>
            <div className="cpb-score">{currentPlayer.score} pts</div>
          </div>
          <Timer
            key={timerKey.current}
            seconds={CONFIG.TIMER_SECONDS}
            onTimeUp={handleTimeUp}
            isPaused={timerPaused}
          />
        </div>

        {/* Question */}
        <div className="glass-card question-card">
          <div className="question-label">
            {question.artist} • {question.songTitle}
          </div>
          <div className="question-text">{question.question}</div>
        </div>

        {/* Answer options */}
        {!showResult && (
          <div className="answer-options">
            {question.options.map((option, index) => (
              <button
                key={index}
                className="answer-btn"
                onClick={() => handleAnswer(index)}
                disabled={selectedAnswer !== null}
                id={`btn-answer-${index}`}
              >
                <span className="option-letter">{optionLetters[index]}</span>
                <span>{option}</span>
              </button>
            ))}
          </div>
        )}

        {/* Show result after answer */}
        {showResult && (
          <>
            <div className="answer-options">
              {question.options.map((option, index) => {
                let className = 'answer-btn';
                if (index === question.correctAnswer) className += ' correct';
                else if (index === selectedAnswer && !isCorrect) className += ' wrong';

                return (
                  <button key={index} className={className} disabled>
                    <span className="option-letter">{optionLetters[index]}</span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="result-feedback">
              {isCorrect ? (
                <>
                  <div className="result-emoji">🎉</div>
                  <div className="result-text" style={{ color: 'var(--accent-cyan)' }}>
                    Correto!
                  </div>
                  <div className="result-points">
                    +{calculateScore(true, timeLeft, CONFIG.TIMER_SECONDS)} pontos
                  </div>
                </>
              ) : (
                <>
                  <div className="result-emoji">{selectedAnswer === -1 ? '⏰' : '😔'}</div>
                  <div className="result-text" style={{ color: selectedAnswer === -1 ? 'var(--accent-orange)' : 'var(--accent-red)' }}>
                    {selectedAnswer === -1 ? 'Tempo Esgotado!' : 'Errou!'}
                  </div>
                  <div className="correction-box">
                    <div className="correction-label">A resposta certa era:</div>
                    <div className="correction-value">{question.options[question.correctAnswer]}</div>
                  </div>
                  {question.explanation && (
                    <div className="result-explanation">
                      <strong>Por quê?</strong> {question.explanation}
                    </div>
                  )}
                </>
              )}

              {question.lyricContext && (
                <div className="lyric-context">
                  🎵 "{question.lyricContext}"
                </div>
              )}
            </div>

            <button
              className="btn btn-primary btn-lg btn-full"
              onClick={handleNext}
              id="btn-next-question"
            >
              {currentQuestion + 1 >= totalQuestions ? '🏆 Ver Resultado' : '➡️ Próxima'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
