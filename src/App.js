// App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import AIBuilderPage from './pages/AIBuilderPage';
import AuthCallback from './pages/AuthCallback';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Homepage route */}
          <Route path="/" element={<HomePage />} />

          {/* AI Builder route */}
          <Route path="/builder" element={<AIBuilderPage />} />

          {/* OAuth callback route */}
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* Redirect any unknown routes to homepage */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;