import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home.js';
import CapturePhoto from './pages/CapturePhoto.js';
import CaptureText from './pages/CaptureText.js';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/capture/photo" element={<CapturePhoto />} />
      <Route path="/capture/text" element={<CaptureText />} />
    </Routes>
  );
}
