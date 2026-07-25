import { GoogleOAuthProvider } from '@react-oauth/google'
import { useEffect, useState } from 'react'
import './App.css'
import { AuthProvider, useAuth } from './useAuth'
import { Dashboard } from './Dashboard'
import { ConnectScreen } from './ConnectScreen'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

function AppContent() {
  const { user, accessToken, loading: authLoading, disconnect } = useAuth()

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {!accessToken ? (
        <ConnectScreen />
      ) : (
        <Dashboard user={user} accessToken={accessToken} onDisconnect={disconnect} />
      )}
    </div>
  )
}

function App() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md bg-white rounded-xl shadow-sm border border-red-100 p-6 text-center">
          <h1 className="text-xl font-semibold text-red-600 mb-2">Missing Configuration</h1>
          <p className="text-slate-600">
            Please set your Google Client ID in the <code className="bg-slate-100 px-1 py-0.5 rounded">.env</code> file.
          </p>
        </div>
      </div>
    )
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </GoogleOAuthProvider>
  )
}

export default App
