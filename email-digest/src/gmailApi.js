import { formatDistanceToNow, format } from 'date-fns'

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me'

function getAuthHeaders(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
  }
}

function getQuery() {
  const after = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000)
  return `is:unread after:${after}`
}

function decodeBase64Url(base64Url) {
  if (!base64Url) return ''
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  try {
    return decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
  } catch {
    return atob(base64)
  }
}

function extractTextFromParts(parts) {
  if (!parts) return ''

  const visited = new Set()

  function findText(partList) {
    for (const part of partList) {
      if (visited.has(part)) continue
      visited.add(part)

      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data)
      }

      if (part.mimeType === 'text/html' && part.body?.data) {
        const html = decodeBase64Url(part.body.data)
        return htmlToText(html)
      }

      if (part.parts?.length) {
        const found = findText(part.parts)
        if (found) return found
      }
    }
    return ''
  }

  return findText(parts)
}

function htmlToText(html) {
  if (typeof window === 'undefined') return html
  const temp = document.createElement('div')
  temp.innerHTML = html
  return temp.textContent || temp.innerText || ''
}

function getEmailBody(message) {
  const payload = message.payload

  if (payload?.body?.data) {
    if (payload.mimeType === 'text/plain') {
      return decodeBase64Url(payload.body.data)
    }
    if (payload.mimeType === 'text/html') {
      return htmlToText(decodeBase64Url(payload.body.data))
    }
  }

  if (payload?.parts) {
    return extractTextFromParts(payload.parts)
  }

  return ''
}

function getHeader(headers, name) {
  return headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || ''
}

function parseSender(fromHeader) {
  if (!fromHeader) return { name: 'Unknown', email: '' }

  const match = fromHeader.match(/^(.*?)\s*<([^>]+)\u003e$/)
  if (match) {
    return {
      name: match[1].trim() || match[2],
      email: match[2].trim(),
    }
  }

  return { name: fromHeader, email: fromHeader }
}

export async function fetchUnreadEmails(accessToken, onProgress) {
  const query = getQuery()
  let pageToken = null
  const allMessageIds = []

  do {
    const params = new URLSearchParams({
      q: query,
      maxResults: '100',
    })
    if (pageToken) params.set('pageToken', pageToken)

    const listRes = await fetch(`${GMAIL_API_BASE}/messages?${params.toString()}`, {
      headers: getAuthHeaders(accessToken),
    })

    if (!listRes.ok) {
      const err = await listRes.json().catch(() => ({}))
      throw new Error(err.error?.message || `Gmail API error: ${listRes.status}`)
    }

    const listData = await listRes.json()
    const messages = listData.messages || []
    allMessageIds.push(...messages.map((m) => m.id))

    pageToken = listData.nextPageToken || null

    if (onProgress) {
      onProgress({ fetched: allMessageIds.length, total: allMessageIds.length })
    }
  } while (pageToken)

  if (allMessageIds.length === 0) {
    return []
  }

  const emails = []

  for (let i = 0; i < allMessageIds.length; i++) {
    const id = allMessageIds[i]

    const detailRes = await fetch(`${GMAIL_API_BASE}/messages/${id}?format=full`, {
      headers: getAuthHeaders(accessToken),
    })

    if (!detailRes.ok) {
      console.error(`Failed to fetch message ${id}: ${detailRes.status}`)
      continue
    }

    const message = await detailRes.json()
    const headers = message.payload?.headers || []
    const sender = parseSender(getHeader(headers, 'From'))
    const subject = getHeader(headers, 'Subject') || '(no subject)'
    const dateHeader = getHeader(headers, 'Date')
    const date = dateHeader ? new Date(dateHeader) : new Date(Number(message.internalDate) || Date.now())

    const body = getEmailBody(message)
    const preview = body.slice(0, 200).trim()

    emails.push({
      id,
      threadId: message.threadId,
      senderName: sender.name,
      senderEmail: sender.email,
      subject,
      date,
      preview,
      body,
    })

    if (onProgress) {
      onProgress({ fetched: i + 1, total: allMessageIds.length })
    }
  }

  return emails.sort((a, b) => b.date - a.date)
}

export function formatEmailDate(date) {
  if (!date) return ''
  const d = new Date(date)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()

  if (isToday) {
    return `Today ${format(d, 'h:mma')}`
  }

  if (d > new Date(now - 24 * 60 * 60 * 1000)) {
    return formatDistanceToNow(d, { addSuffix: true })
  }

  return format(d, 'MMM d, h:mma')
}

export function getGmailUrl(messageId) {
  return `https://mail.google.com/mail/u/0/#inbox/${messageId}`
}
