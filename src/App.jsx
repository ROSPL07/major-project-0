import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import Dashboard from './pages/Dashboard'
import Settings from './pages/Settings'
import Scan from './pages/Scan' // Import the new Scan page
import { AppProvider, useAppContext } from './store/AppContext'

function Layout() {
  const { elderlyMode } = useAppContext();
  
  return (
    <div className={`app ${elderlyMode ? 'elderly-on' : ''}`}>
      <Header />
      <main className="content">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

function AppWithProvider() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/scan" element={<Scan />} /> {/* Add the new route */}
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <AppProvider>
      <AppWithProvider />
    </AppProvider>
  )
}

export default App