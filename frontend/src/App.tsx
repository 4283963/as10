import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MarketAnalysis from './pages/MarketAnalysis';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/market/analysis" element={<MarketAnalysis />} />
        <Route path="/" element={<Navigate to="/market/analysis" replace />} />
        <Route path="*" element={<Navigate to="/market/analysis" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
