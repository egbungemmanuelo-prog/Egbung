import { createContext, useState, useCallback, useEffect, useRef } from 'react'

const AuthContext = createContext(null)
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const USERINFO_URL = 'https://www.googleapis.com/oauth2/v1/userinfo?alt=json'

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const tokenClientRef = useRef(null)

  const fetchUserInfo = useCallback(async (token) => {
    try {
      const res = await fetch(USERINFO_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      })
      if (!res.ok) throw new Error('Failed to fetch user info')
      const data = await res.json()
      setUser({
        name: data.name || 'User',
        email: data.email || '',
        picture: data.picture || '',
      })
    } catch (err) {
      console.error('Failed to fetch user info', err)
      setUser({ name: 'User', email: '', picture: '' })
    }
  }, [])

  const requestAccessToken = useCallback(() => {
    setLoading(true)

    if (!window.google?.accounts?.oauth2) {
      console.error('Google Identity Services not loaded')
      setLoading(false)
      return
    }

    if (!tokenClientRef.current) {
      tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        scope: GMAIL_SCOPE,
        callback: async (tokenResponse) => {
          setLoading(false)
          if (tokenResponse?.access_token) {
            setAccessToken(tokenResponse.access_token)
            await fetchUserInfo(tokenResponse.access_token)
          } else {
            console.error('No access_token in response', tokenResponse)
          }
        },
        error_callback: (err) => {
          setLoading(false)
          console.error('Google token request failed', err)
        },
      })
    }

    tokenClientRef.current.requestAccessToken()
  }, [fetchUserInfo])

  const disconnect = useCallback(() => {
    if (window.google?.accounts?.oauth2 && accessToken) {
      try {
        window.google.accounts.oauth2.revoke(accessToken, () => {
          console.log('Google access token revoked')
        })
      } catch (err) {
        console.error('Failed to revoke token', err)
      }
    }
    setAccessToken(null)
    setUser(null)
  }, [accessToken])

  useEffect(() => {
    return () => {
      tokenClientRef.current = null
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login: requestAccessToken, disconnect }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export { AuthContext }
