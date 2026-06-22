import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Disambiguation from './pages/Disambiguation'
import Timing from './pages/Timing'
import Viewport from './pages/Viewport'
import FocusTrap from './pages/FocusTrap'
import StaleRef from './pages/StaleRef'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/disambiguation" element={<Disambiguation />} />
        <Route path="/timing" element={<Timing />} />
        <Route path="/viewport" element={<Viewport />} />
        <Route path="/focus-trap" element={<FocusTrap />} />
        <Route path="/stale-ref" element={<StaleRef />} />
      </Routes>
    </BrowserRouter>
  )
}
