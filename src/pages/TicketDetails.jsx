
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import TicketFeedback from '../components/TicketFeedback'

function TicketDetails() {
  const { ticketId } = useParams()
  const { user } = useAuth()

  const [ticket, setTicket] = useState(null)
  const [messages, setMessages] = useState([])
  const [history, setHistory] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [copied, setCopied] = useState(false)
  const [showAllMessages, setShowAllMessages] = useState(false)

  const refreshingRef = useRef(false)
  const chatEndRef = useRef(null)

  // REFRESH TICKET DATA
  const refreshTicket = useCallback(async (showLoader = false) => {
    if (refreshingRef.current) return

    refreshingRef.current = true

    if (showLoader) {
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      setError('')

      const ticketResponse = await api.get(`/tickets/${ticketId}`)
      setTicket(ticketResponse.data)

      try {
        const response = await api.get(`/tickets/${ticketId}/messages`)
        setMessages(Array.isArray(response.data) ? response.data : [])
      } catch (err) {
        console.error('Messages refresh failed:', err)
      }

      try {
        const response = await api.get(`/tickets/${ticketId}/history`)
        setHistory(Array.isArray(response.data) ? response.data : [])
      } catch (err) {
        console.error('History refresh failed:', err)
      }

      setLastUpdated(new Date())
    } catch (err) {
      console.error('Ticket refresh failed:', err)
      setError(
        err.response?.data?.message ||
        'Unable to refresh ticket details.'
      )
    } finally {
      refreshingRef.current = false
      setLoading(false)
      setRefreshing(false)
    }
  }, [ticketId])

  useEffect(() => {
    refreshTicket(true)

    const interval = setInterval(() => {
      refreshTicket(false)
    }, 15000)

    return () => clearInterval(interval)
  }, [refreshTicket])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    })
  }, [messages, showAllMessages])

  // SEND CUSTOMER MESSAGE
  const sendMessage = async (e) => {
    e.preventDefault()

    if (!message.trim() || sending) return

    try {
      setSending(true)
      setError('')

      await api.post(`/tickets/${ticketId}/messages`, {
        message: message.trim()
      })

      setMessage('')
      await refreshTicket(false)
    } catch (err) {
      console.error('Sending message failed:', err)
      setError(
        err.response?.data?.message ||
        'Unable to send message.'
      )
    } finally {
      setSending(false)
    }
  }

  // COPY TICKET NUMBER
  const copyTicketNumber = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketNumber)
      setCopied(true)

      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy failed:', err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          <p className="mt-4 font-medium text-slate-600">
            Loading ticket details...
          </p>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Unable to load ticket
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error || 'Ticket not found.'}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => refreshTicket(true)}
              className="rounded-xl bg-purple-600 px-5 py-2.5 font-semibold text-white hover:bg-purple-700"
            >
              Try Again
            </button>

            <Link
              to="/customer"
              className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isCustomer =
    Number(user?.userId) === Number(ticket.customerId)

  const canReply =
    isCustomer &&
    ['OPEN', 'IN_PROGRESS'].includes(ticket.status)

  const canGiveFeedback =
    isCustomer &&
    ['RESOLVED', 'CLOSED'].includes(ticket.status)

  const visibleMessages = showAllMessages
    ? messages
    : messages.slice(-5)

  const hiddenMessageCount = Math.max(messages.length - 5, 0)

  const statusStyles = {
    OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CLOSED: 'bg-slate-100 text-slate-600 border-slate-200'
  }

  const priorityStyles = {
    LOW: 'bg-sky-50 text-sky-700',
    MEDIUM: 'bg-amber-50 text-amber-700',
    HIGH: 'bg-orange-50 text-orange-700',
    CRITICAL: 'bg-red-50 text-red-700'
  }

  const slaStyles = {
    ON_TRACK: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    WARNING: 'bg-amber-50 text-amber-700 border-amber-200',
    BREACHED: 'bg-red-50 text-red-700 border-red-200'
  }

  const formatDate = (value) => {
    if (!value) return '-'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '-'

    return date.toLocaleString()
  }

  // SUPPORT BOTH SLA PROPERTY NAMINGS
  const firstResponseDeadline =
    ticket.firstResponseDueAt ?? ticket.firstResponseDeadline

  const resolutionDeadline =
    ticket.resolutionDueAt ?? ticket.resolutionDeadline

  const formatStatus = (value) => {
    if (!value) return '-'
    return value.replaceAll('_', ' ')
  }

  const getSenderName = (item) => (
    item.senderName ||
    item.sender?.name ||
    item.senderEmail ||
    'Support Team'
  )

  const isMyMessage = (item) => {
    const senderId =
      item.senderId ??
      item.sender?.userId ??
      item.sender?.id

    return (
      senderId !== undefined &&
      Number(senderId) === Number(user?.userId)
    )
  }

  const getActivityIcon = (action) => {
    const value = (action || '').toLowerCase()

    if (value.includes('creat')) return '＋'
    if (value.includes('assign')) return '↗'
    if (value.includes('status')) return '◉'
    if (value.includes('resolv')) return '✓'
    if (value.includes('clos')) return '×'

    return '•'
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">

        {/* NAVIGATION */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/customer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-purple-700"
          >
            <span className="text-lg">←</span>
            Back to Dashboard
          </Link>

          <button
            onClick={() => refreshTicket(false)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-purple-50 disabled:opacity-50"
          >
            <span className={refreshing ? 'animate-spin' : ''}>↻</span>
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* TICKET HEADER */}
        <section className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold tracking-wide text-purple-700">
                SUPPORT TICKET
              </div>

              <span className="text-sm font-semibold text-slate-500">
                {ticket.ticketNumber}
              </span>

              <button
                onClick={copyTicketNumber}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:border-purple-300 hover:text-purple-700"
              >
                {copied ? 'Copied ✓' : 'Copy ID'}
              </button>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                  {ticket.subject}
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Review your support request and communicate with our support team.
                </p>
              </div>

              <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold ${
                statusStyles[ticket.status] ||
                'border-slate-200 bg-slate-100 text-slate-700'
              }`}>
                <span className="h-2 w-2 rounded-full bg-current" />
                {formatStatus(ticket.status)}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span>Ticket created: {formatDate(ticket.createdAt)}</span>
              <span>Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Updating...'}</span>
              <span>Auto-refresh every 15 seconds</span>
            </div>
          </div>
        </section>

        {/* TWO COLUMN LAYOUT */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(300px,3fr)]">

          {/* LEFT COLUMN */}
          <main className="min-w-0 space-y-4">

            {/* ISSUE DESCRIPTION */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-lg text-purple-700">
                  ▤
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Issue Description
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Details provided when this ticket was created
                  </p>
                </div>
              </div>

              <div className="py-4">
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {ticket.description || 'No description provided.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>Created: {formatDate(ticket.createdAt)}</span>
                <span>Ticket: {ticket.ticketNumber}</span>
              </div>
            </section>

            {/* TICKET ACTIVITY */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-base text-indigo-700">
                  ◷
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Ticket Activity
                  </h2>
                  <p className="text-xs text-slate-500">
                    History of your ticket updates
                  </p>
                </div>

                <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  {history.length} activities
                </span>
              </div>

              {history.length === 0 ? (
                <div className="py-7 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-lg">
                    ◷
                  </div>

                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    No activity yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Ticket updates will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  {history.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative flex gap-3 pb-4 last:pb-0"
                    >
                      {index !== history.length - 1 && (
                        <div className="absolute left-[15px] top-8 h-[calc(100%-20px)] w-px bg-purple-100" />
                      )}

                      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-purple-100 bg-purple-50 text-xs font-bold text-purple-700">
                        {getActivityIcon(item.action)}
                      </div>

                      <div className="min-w-0 flex-1 rounded-lg border border-slate-100 p-3">
                        <p className="text-sm font-bold text-slate-800">
                          {formatStatus(item.action)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-600">
                            {item.oldValue || 'New'}
                          </span>

                          <span className="text-purple-500">→</span>

                          <span className="rounded-md bg-purple-50 px-2 py-1 font-semibold text-purple-700">
                            {item.newValue || '-'}
                          </span>
                        </div>

                        <p className="mt-2 text-[11px] text-slate-400">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* CONVERSATION */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-lg text-blue-700">
                    ☏
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Conversation
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Communication with your support team
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    {messages.length} messages
                  </span>

                  {hiddenMessageCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllMessages(value => !value)}
                      className="text-xs font-bold text-purple-700 transition hover:text-purple-900 hover:underline"
                    >
                      {showAllMessages
                        ? 'Show less ↑'
                        : `Read more (${hiddenMessageCount}) →`}
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[450px] min-h-[180px] space-y-4 overflow-y-auto bg-slate-50/70 p-3 sm:p-4">
                {messages.length === 0 ? (
                  <div className="flex min-h-[160px] flex-col items-center justify-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl shadow-sm">
                      💬
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No messages yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Your conversation will appear here.
                    </p>
                  </div>
                ) : (
                  visibleMessages.map((item) => {
                    const mine = isMyMessage(item)

                    return (
                      <div
                        key={item.id}
                        className={`flex items-end gap-2.5 ${
                          mine ? 'flex-row-reverse' : 'flex-row'
                        }`}
                      >
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          mine
                            ? 'bg-purple-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700'
                        }`}>
                          {getSenderName(item).charAt(0).toUpperCase()}
                        </div>

                        <div className={`flex max-w-[88%] flex-col sm:max-w-[78%] ${
                          mine ? 'items-end' : 'items-start'
                        }`}>
                          <div className={`mb-1 flex flex-wrap items-center gap-2 ${
                            mine ? 'justify-end' : 'justify-start'
                          }`}>
                            <span className="text-[11px] font-semibold text-slate-700">
                              {getSenderName(item)}
                            </span>

                            <span className="text-[10px] text-slate-400">
                              {formatDate(item.createdAt)}
                            </span>
                          </div>

                          <div className={`rounded-xl px-3 py-2.5 shadow-sm ${
                            mine
                              ? 'rounded-br-sm bg-purple-600 text-white'
                              : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700'
                          }`}>
                            <p className="whitespace-pre-wrap break-words text-[13px] leading-5">
                              {item.message || item.content || item.body}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}

                <div ref={chatEndRef} />
              </div>

              {canReply ? (
                <form
                  onSubmit={sendMessage}
                  className="border-t border-slate-100 bg-white p-4"
                >
                  <label className="mb-2 block text-sm font-bold text-slate-800">
                    Write a reply
                  </label>

                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message to the support team..."
                    rows={2}
                    maxLength={5000}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-purple-400 focus:bg-white focus:ring-4 focus:ring-purple-50"
                  />

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                      {message.length}/5000 characters
                    </p>

                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sending ? 'Sending...' : 'Send Message'}
                      {!sending && <span>➤</span>}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs leading-5 text-slate-600">
                    {isCustomer
                      ? 'Replies are disabled because this ticket is resolved or closed.'
                      : 'Replying is available from the customer or assigned support workspace.'}
                  </p>
                </div>
              )}
            </section>
          </main>

          {/* RIGHT SIDEBAR */}
          <aside className="min-w-0 space-y-4">

            {/* TICKET OVERVIEW */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-lg text-purple-700">
                  ▦
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Ticket Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Current ticket information
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Status
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-800">
                    {formatStatus(ticket.status)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Priority
                  </p>
                  <span className={`mt-1.5 inline-block rounded-md px-2 py-1 text-xs font-bold ${
                    priorityStyles[ticket.priority] ||
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {ticket.priority || '-'}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Category ID
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-800">
                    {ticket.categoryId ?? '-'}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Created
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-800">
                    {ticket.createdAt
                      ? new Date(ticket.createdAt).toLocaleDateString()
                      : '-'}
                  </p>
                </div>
              </div>
            </section>

            {/* SLA TRACKING */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">
                  ◷
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    SLA Tracking
                  </h2>
                  <p className="text-xs text-slate-500">
                    Service-level agreement
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Current SLA Status
                </span>

                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  slaStyles[ticket.slaStatus] ||
                  'border-slate-200 bg-slate-100 text-slate-600'
                }`}>
                  {formatStatus(ticket.slaStatus)}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    <p className="text-[10px] font-semibold text-slate-500">
                      FIRST RESPONSE DEADLINE
                    </p>
                  </div>

                  <p className="mt-1.5 text-xs font-bold text-slate-800">
                    {formatDate(firstResponseDeadline)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-purple-500" />
                    <p className="text-[10px] font-semibold text-slate-500">
                      RESOLUTION DEADLINE
                    </p>
                  </div>

                  <p className="mt-1.5 text-xs font-bold text-slate-800">
                    {formatDate(resolutionDeadline)}
                  </p>
                </div>
              </div>
            </section>

            {/* CUSTOMER FEEDBACK */}
            {canGiveFeedback && (
              <section className="rounded-2xl border border-purple-100 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-lg">
                    ⭐
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Customer Feedback
                    </h2>
                    <p className="text-xs text-slate-500">
                      Rate your support experience
                    </p>
                  </div>
                </div>

                <TicketFeedback ticketId={ticket.id} />
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

export default TicketDetails
