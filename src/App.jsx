// Dependencies
import { Routes, Route } from 'react-router-dom';

// Component
import Framepage from './pages/FramePage'

function App() {
  return (
    <div className="min-h-dvh bg-[linear-gradient(90deg,#102548_0%,#0D1328_55%,#1F1A44_100%)]">
      <Routes>
        <Route path="/" element={<Framepage />} />
      </Routes>
    </div>
  )
}

export default App
