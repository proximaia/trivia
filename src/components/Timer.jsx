import React, { useState, useEffect, useRef, useCallback } from 'react';

export default function Timer({ seconds, onTimeUp, isPaused = false }) {
  const [timeLeft, setTimeLeft] = useState(seconds);
  const intervalRef = useRef(null);
  const onTimeUpRef = useRef(onTimeUp);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    setTimeLeft(seconds);
  }, [seconds]);

  useEffect(() => {
    if (isPaused) {
      clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          if (onTimeUpRef.current) onTimeUpRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [isPaused, seconds]);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const progress = (timeLeft / seconds) * circumference;

  const colorClass = timeLeft > seconds * 0.5 ? '' : timeLeft > seconds * 0.25 ? 'warning' : 'danger';

  return (
    <div className="timer-container">
      <div className="timer-circle">
        <svg viewBox="0 0 60 60">
          <circle className="timer-bg" cx="30" cy="30" r={radius} />
          <circle
            className={`timer-progress ${colorClass}`}
            cx="30"
            cy="30"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
          />
        </svg>
        <span className="timer-text">{timeLeft}</span>
      </div>
    </div>
  );
}

// Export a hook to track time for scoring
export function useTimerValue(seconds, isPaused) {
  const [timeLeft, setTimeLeft] = useState(seconds);

  useEffect(() => {
    setTimeLeft(seconds);
  }, [seconds]);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused, seconds]);

  return timeLeft;
}
