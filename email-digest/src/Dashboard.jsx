import { useEffect, useState } from 'react'
import { RefreshCw, LogOut, Mail, AlertCircle, Inbox } from 'lucide-react'
import { fetchUnreadEmails, formatEmailDate, getGmailUrl } from './gmailApi'

export function Dashboard({ user, accessToken, onDisconnect }) {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState(null)

  const loadEmails = async () => {
    setLoading(true)
    setError(null)
    setProgress(null)

    try {
      const result = await fetchUnreadEmails(accessToken, (p) => {
        setProgress(p)
      })
      setEmails(result)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
      setProgress(null)
    }
  }

  useEffect(() => {
    loadEmails()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const unreadCount = emails.length

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Daily Email Digest</h1>
              <p className="text-sm text-slate-500">{user?.email || 'Connected account'}</p>
            </div>
          </div>
          <button
            onClick={onDisconnect}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Disconnect
          </button>
        </header>

        {/* Subheader */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              {loading && !emails.length
                ? 'Fetching unread emails...'
                : `${unreadCount} unread email${unreadCount !== 1 ? 's' : ''} in the last 24 hours`}
            </h2>
            {progress && progress.total > 0 && progress.fetched < progress.total && (
              <p className="text-sm text-slate-500 mt-1">
                Fetching emails… {progress.fetched} of {progress.total}
              </p>
            )}
          </div>
          <button
            onClick={loadEmails}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading && emails.length === 0 && (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm animate-pulse">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                    <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                    <div className="h-3 bg-slate-200 rounded w-full"></div>
                    <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-6 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-red-100 rounded-full mb-3">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && emails.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-50 rounded-full mb-4">
              <Inbox className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">You're all caught up!</h3>
            <p className="text-slate-600">No unread emails in the last 24 hours. 🎉</p>
          </div>
        )}

        {/* Email cards */}
        {!error && emails.length > 0 && (
          <div className="space-y-4">
            {emails.map((email) => (
              <article
                key={email.id}
                className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {email.senderName}
                      {email.senderEmail && email.senderEmail !== email.senderName && (
                        <span className="font-normal text-slate-500">
                          {' '}
                          &lt;{email.senderEmail}&gt;
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="text-sm text-slate-500 whitespace-nowrap">{formatEmailDate(email.date)}</p>
                </div>

                <h3 className="font-semibold text-slate-800 mb-2">{email.subject}</h3>

                {email.preview && (
                  <p className="text-slate-600 text-sm mb-4 line-clamp-2">{email.preview}</p>
                )}

                <a
                  href={getGmailUrl(email.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
                >
                  View in Gmail →
                </a>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
