import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import PlaylistSetup from './pages/PlaylistSetup';
import SongList from './pages/SongList';
import PlayerSetup from './pages/PlayerSetup';
import Game from './pages/Game';
import Scoreboard from './pages/Scoreboard';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/playlist" element={<PlaylistSetup />} />
        <Route path="/songs" element={<SongList />} />
        <Route path="/players" element={<PlayerSetup />} />
        <Route path="/game" element={<Game />} />
        <Route path="/scoreboard" element={<Scoreboard />} />
      </Routes>
    </Router>
  );
}
