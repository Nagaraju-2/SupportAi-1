
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'

function AgentTicketDetails() {
  const { ticketId } = useParams()

  const [ticket, setTicket] = useState(null)
  const [messages, setMessages] = useState([])
  const [history, setHistory] = useState([])
  const [message, setMessage] = useState('')
  const [newStatus, setNewStatus] = useState('')

  const [loading, setLoading] = useState(true)
  const [savingStatus, setSavingStatus] = useState(false)
  const [sending, setSending] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // AI states
  const [aiAnalysis, setAiAnalysis] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  const [aiReply, setAiReply] = useState('')
  const [aiReplyLoading, setAiReplyLoading] = useState(false)
  const [aiReplyError, setAiReplyError] = useState('')

  const [aiSummary, setAiSummary] = useState('')
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false)
  const [aiSummaryError, setAiSummaryError] = useState('')

  const [aiSentiment, setAiSentiment] = useState('')
  const [aiSentimentLoading, setAiSentimentLoading] = useState(false)
  const [aiSentimentError, setAiSentimentError] = useState('')

  // Independent expandable AI sections
  const [openAiSections, setOpenAiSections] = useState({
    analysis: true,
    summary: false,
    sentiment: false,
    reply: false
  })

  const toggleAiSection = (section) => {
    setOpenAiSections(previous => ({
      ...previous,
      [section]: !previous[section]
    }))
  }

  // LOAD TICKET DETAILS
  const loadDetails = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const ticketResponse = await api.get(`/tickets/${ticketId}`)
      const ticketData = ticketResponse.data

      setTicket(ticketData)
      setNewStatus(ticketData.status)

      const [messageResult, historyResult] = await Promise.all([
        api.get(`/tickets/${ticketId}/messages`),
        api.get(`/tickets/${ticketId}/history`)
      ])

      setMessages(
        Array.isArray(messageResult.data) ? messageResult.data : []
      )

      setHistory(
        Array.isArray(historyResult.data) ? historyResult.data : []
      )
    } catch (err) {
      console.error('Loading ticket failed:', err)
      setError(
        err.response?.data?.message || 'Unable to load ticket.'
      )
    } finally {
      setLoading(false)
    }
  }, [ticketId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // COPY AI RESULT
  const copyText = async (value, label) => {
    if (!value) return

    try {
      await navigator.clipboard.writeText(value)
      setSuccess(`${label} copied successfully.`)
      setTimeout(() => setSuccess(''), 3000)
    } catch {
      setError('Unable to copy. Please try again.')
    }
  }

  // AI TICKET ANALYSIS
  const analyzeTicket = async () => {
    try {
      setAiLoading(true)
      setAiError('')
      setAiAnalysis('')

      const response = await api.post(
        `/ai/tickets/${ticketId}/analyze`
      )

      setAiAnalysis(
        response.data.answer || 'No analysis returned.'
      )
    } catch (err) {
      console.error('AI analysis error:', err)
      setAiError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to analyze ticket. Please try again.'
      )
    } finally {
      setAiLoading(false)
    }
  }

  // AI REPLY SUGGESTION
  const generateAiReply = async () => {
    try {
      setAiReplyLoading(true)
      setAiReplyError('')
      setAiReply('')

      const response = await api.post(
        `/ai/tickets/${ticketId}/suggest-reply`
      )

      const suggestedReply = response.data.answer || ''

      setAiReply(suggestedReply)
      setMessage(suggestedReply)
    } catch (err) {
      console.error('AI reply error:', err)
      setAiReplyError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to generate an AI reply.'
      )
    } finally {
      setAiReplyLoading(false)
    }
  }

  // AI SUMMARY
  const summarizeTicket = async () => {
    try {
      setAiSummaryLoading(true)
      setAiSummaryError('')
      setAiSummary('')

      const response = await api.post(
        `/ai/tickets/${ticketId}/summarize`
      )

      setAiSummary(
        response.data.answer || 'No summary returned.'
      )
    } catch (err) {
      console.error('AI summary error:', err)
      setAiSummaryError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to summarize ticket.'
      )
    } finally {
      setAiSummaryLoading(false)
    }
  }

  // AI SENTIMENT
  const analyzeSentiment = async () => {
    try {
      setAiSentimentLoading(true)
      setAiSentimentError('')
      setAiSentiment('')

      const response = await api.post(
        `/ai/tickets/${ticketId}/sentiment`
      )

      setAiSentiment(
        response.data.answer ||
        'No sentiment analysis returned.'
      )
    } catch (err) {
      console.error('AI sentiment error:', err)
      setAiSentimentError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to analyse customer sentiment.'
      )
    } finally {
      setAiSentimentLoading(false)
    }
  }

  // UPDATE STATUS
  const updateStatus = async (e) => {
    e.preventDefault()

    if (!newStatus || newStatus === ticket.status) return

    try {
      setSavingStatus(true)
      setError('')
      setSuccess('')

      const response = await api.patch(
        `/tickets/${ticketId}/status`,
        { status: newStatus }
      )

      setTicket(response.data)
      setNewStatus(response.data.status)
      setSuccess('Ticket status updated successfully.')

      const historyResponse = await api.get(
        `/tickets/${ticketId}/history`
      )

      setHistory(
        Array.isArray(historyResponse.data)
          ? historyResponse.data
          : []
      )
    } catch (err) {
      console.error('Status update failed:', err)
      setError(
        err.response?.data?.message ||
        'Unable to update ticket status.'
      )
    } finally {
      setSavingStatus(false)
    }
  }

  // SEND CUSTOMER MESSAGE
  const sendMessage = async (e) => {
    e.preventDefault()

    if (!message.trim()) return

    try {
      setSending(true)
      setError('')
      setSuccess('')

      await api.post(
        `/tickets/${ticketId}/messages`,
        { message: message.trim() }
      )

      setMessage('')
      setAiReply('')

      const response = await api.get(
        `/tickets/${ticketId}/messages`
      )

      setMessages(
        Array.isArray(response.data) ? response.data : []
      )

      setSuccess('Message sent successfully.')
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

  // LOADING
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm font-semibold text-slate-600">
            Loading ticket details...
          </p>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-red-600">
            {error || 'Ticket not found.'}
          </p>
          <Link
            to="/agent"
            className="mt-5 inline-block font-semibold text-indigo-600"
          >
            ← Back to Agent Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const statusColors = {
    OPEN: 'bg-blue-50 text-blue-700 ring-blue-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-amber-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    CLOSED: 'bg-slate-100 text-slate-600 ring-slate-200'
  }

  const priorityColors = {
    LOW: 'bg-slate-100 text-slate-700',
    MEDIUM: 'bg-blue-50 text-blue-700',
    HIGH: 'bg-orange-50 text-orange-700',
    CRITICAL: 'bg-red-50 text-red-700'
  }

  const slaColors = {
    ON_TRACK: 'bg-emerald-50 text-emerald-700',
    WARNING: 'bg-amber-50 text-amber-700',
    BREACHED: 'bg-red-50 text-red-700'
  }

  const canReply = ['OPEN', 'IN_PROGRESS'].includes(ticket.status)

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-800">

      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/agent"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-extrabold text-white"
            >
              S
            </Link>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                SupportAI
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                Agent Workspace
              </p>
            </div>
          </div>

          <Link
            to="/agent"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <span>←</span>
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1700px] px-4 py-6 sm:px-6 lg:px-8">

        {/* PAGE HEADING */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link to="/agent" className="hover:text-indigo-600">
                Agent Dashboard
              </Link>
              <span>/</span>
              <span className="text-slate-700">Ticket Details</span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Ticket Workspace
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Review the issue, communicate with the customer and resolve the ticket.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Ticket Number
            </p>
            <p className="mt-1 text-sm font-extrabold text-indigo-700">
              {ticket.ticketNumber}
            </p>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError('')}
              className="font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <p>{success}</p>
            <button
              type="button"
              onClick={() => setSuccess('')}
              className="font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* TICKET TITLE BAR */}
        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">
                Customer Support Request
              </p>
              <h1 className="mt-2 break-words text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">
                {ticket.subject}
              </h1>
              <p className="mt-2 text-xs text-slate-500">
                Created {formatDate(ticket.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-lg px-3 py-2 text-xs font-bold ring-1 ${
                  statusColors[ticket.status] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {ticket.status?.replace('_', ' ')}
              </span>

              <span
                className={`rounded-lg px-3 py-2 text-xs font-bold ${
                  priorityColors[ticket.priority] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {ticket.priority || 'NO PRIORITY'}
              </span>

              <span
                className={`rounded-lg px-3 py-2 text-xs font-bold ${
                  slaColors[ticket.slaStatus] || 'bg-slate-100 text-slate-700'
                }`}
              >
                SLA: {ticket.slaStatus || 'N/A'}
              </span>
            </div>
          </div>
        </section>

        {/* MAIN 65:35 LAYOUT */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.86fr)_minmax(320px,1fr)]">

          {/* ================================================== */}
          {/* LEFT COLUMN - 65% */}
          {/* ================================================== */}
          <div className="min-w-0 space-y-5">

            {/* ISSUE DESCRIPTION */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <SectionHeading
                title="Issue Description"
                subtitle="Understand the problem reported by the customer."
                icon="▤"
              />

              <div className="border-t border-slate-100 px-5 py-5 sm:px-6">
                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                  {ticket.description || 'No description provided.'}
                </p>
              </div>
            </section>

            {/* CUSTOMER CONVERSATION */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="p-5 sm:p-6">
                <SectionHeading
                  title="Customer Conversation"
                  subtitle="Review messages and communicate with the customer."
                  icon="✉"
                />
              </div>

              <div className="border-t border-slate-100 bg-[#fafbfe] p-4 sm:p-6">
                {messages.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-400">
                      ✉
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-600">
                      No messages yet
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      The conversation will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map(item => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                              {(item.senderName || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">
                                {item.senderName || 'User'}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Conversation message
                              </p>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-400">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                          {item.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* REPLY EDITOR */}
              {canReply ? (
                <form
                  onSubmit={sendMessage}
                  className="border-t border-slate-200 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Reply to Customer
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Write your response or use the AI suggestion.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        toggleAiSection('reply')
                      }}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      ✦ {openAiSections.reply ? 'AI Reply Open' : 'Use AI Reply'}
                    </button>
                  </div>

                  {aiReply && (
                    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                          AI suggested response
                        </p>
                        <button
                          type="button"
                          onClick={() => copyText(aiReply, 'AI reply')}
                          className="text-xs font-bold text-indigo-700 hover:underline"
                        >
                          Copy suggestion
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {aiReply}
                      </p>
                      <p className="mt-2 text-[11px] text-indigo-600">
                        This suggestion is available in the reply editor. Review before sending.
                      </p>
                    </div>
                  )}

                  <textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    rows={5}
                    placeholder="Type your message to the customer..."
                    className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-400">
                      AI suggestions require your review.
                    </p>

                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sending ? 'Sending...' : 'Send Reply →'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-slate-100 p-5">
                  <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    This ticket is resolved or closed. Replies are disabled.
                  </div>
                </div>
              )}
            </section>

            {/* TICKET HISTORY */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <SectionHeading
                title="Ticket Activity"
                subtitle="Track changes and actions performed on this ticket."
                icon="◷"
              />

              {history.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-7 text-center">
                  <p className="text-sm text-slate-500">
                    No activity recorded yet.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {history.map(item => (
                    <div
                      key={item.id}
                      className="relative border-l-2 border-indigo-100 pl-5"
                    >
                      <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-white bg-indigo-500 ring-2 ring-indigo-100" />

                      <p className="text-sm font-bold text-slate-800">
                        {item.action}
                      </p>

                      <p className="mt-1 break-words text-sm text-slate-600">
                        {item.oldValue || 'New'} → {item.newValue || '-'}
                      </p>

                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ================================================== */}
          {/* RIGHT COLUMN - 35% */}
          {/* ================================================== */}
          <aside className="min-w-0 space-y-5">

            {/* AI ASSISTANT */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 bg-[#f8f8ff] p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl text-white">
                    ✦
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      AI Assistant
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Intelligent ticket assistance
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Use AI tools to understand the issue and prepare better customer responses.
                </p>
              </div>

              <div className="space-y-3 p-3 sm:p-4">

                {/* AI ANALYSIS */}
                <AiAccordion
                  title="Ticket Analysis"
                  description="Detailed analysis and recommendations"
                  icon="✦"
                  open={openAiSections.analysis}
                  onToggle={() => toggleAiSection('analysis')}
                >
                  <AiPanel
                    title="Full Ticket Analysis"
                    description="Analyze the ticket and its available context."
                    buttonText="Analyze Ticket"
                    loadingText="Analyzing ticket..."
                    loading={aiLoading}
                    error={aiError}
                    result={aiAnalysis}
                    onRun={analyzeTicket}
                    onCopy={() => copyText(aiAnalysis, 'AI analysis')}
                    accent="violet"
                  />
                </AiAccordion>

                {/* AI SUMMARY */}
                <AiAccordion
                  title="Ticket Summary"
                  description="Quick overview of the customer issue"
                  icon="▤"
                  open={openAiSections.summary}
                  onToggle={() => toggleAiSection('summary')}
                >
                  <AiPanel
                    title="AI Summary"
                    description="Generate a concise summary of this ticket."
                    buttonText="Generate Summary"
                    loadingText="Preparing summary..."
                    loading={aiSummaryLoading}
                    error={aiSummaryError}
                    result={aiSummary}
                    onRun={summarizeTicket}
                    onCopy={() => copyText(aiSummary, 'AI summary')}
                    accent="blue"
                  />
                </AiAccordion>

                {/* AI SENTIMENT */}
                <AiAccordion
                  title="Sentiment Analysis"
                  description="Understand customer emotional tone"
                  icon="♡"
                  open={openAiSections.sentiment}
                  onToggle={() => toggleAiSection('sentiment')}
                >
                  <AiPanel
                    title="Customer Sentiment"
                    description="Analyze the customer's emotional tone."
                    buttonText="Analyze Sentiment"
                    loadingText="Analyzing sentiment..."
                    loading={aiSentimentLoading}
                    error={aiSentimentError}
                    result={aiSentiment}
                    onRun={analyzeSentiment}
                    onCopy={() => copyText(aiSentiment, 'Sentiment analysis')}
                    accent="orange"
                  />
                </AiAccordion>

                {/* AI REPLY */}
                <AiAccordion
                  title="Suggested Reply"
                  description="Prepare a customer response"
                  icon="✉"
                  open={openAiSections.reply}
                  onToggle={() => toggleAiSection('reply')}
                >
                  <div className="space-y-3">
                    <p className="text-xs leading-5 text-slate-500">
                      Generate a response suggestion and place it in the reply editor.
                    </p>

                    {aiReplyError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                        {aiReplyError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={generateAiReply}
                      disabled={aiReplyLoading || !canReply}
                      className="w-full rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {aiReplyLoading
                        ? 'Generating reply...'
                        : '✦ Generate AI Reply'}
                    </button>

                    {aiReply && (
                      <div className="rounded-lg border border-indigo-100 bg-indigo-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                          Suggestion generated
                        </p>
                        <p className="mt-2 text-xs leading-5 text-slate-600">
                          Your suggestion has been placed in the reply editor on the left.
                        </p>
                        <button
                          type="button"
                          onClick={() => copyText(aiReply, 'AI reply')}
                          className="mt-2 text-xs font-bold text-indigo-700 hover:underline"
                        >
                          Copy suggestion
                        </button>
                      </div>
                    )}

                    {!canReply && (
                      <p className="text-[11px] text-slate-400">
                        Reply generation is unavailable for resolved or closed tickets.
                      </p>
                    )}
                  </div>
                </AiAccordion>
              </div>

              <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-[10px] leading-5 text-slate-500">
                  AI output is a recommendation. Verify it before taking action or sending a response.
                </p>
              </div>
            </section>

            {/* MANAGE STATUS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                title="Manage Ticket"
                subtitle="Update the ticket progress."
                icon="↻"
              />

              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Current Status
                </p>
                <span
                  className={`mt-2 inline-flex rounded-lg px-3 py-1.5 text-xs font-bold ring-1 ${
                    statusColors[ticket.status] || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {ticket.status?.replace('_', ' ')}
                </span>
              </div>

              <form onSubmit={updateStatus} className="mt-4 space-y-3">
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-600">
                    Change Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={savingStatus || newStatus === ticket.status}
                  className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </form>
            </section>

            {/* SLA DETAILS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                title="SLA Information"
                subtitle="Service-level deadlines for this ticket."
                icon="◷"
              />

              <div className="mt-4 space-y-3">
                <DeadlineCard
                  label="First Response Due"
                  value={formatDate(ticket.firstResponseDueAt)}
                  icon="◷"
                />

                <DeadlineCard
                  label="Resolution Due"
                  value={formatDate(ticket.resolutionDueAt)}
                  icon="⌛"
                />

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    SLA Status
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-lg px-3 py-1.5 text-xs font-bold ${
                      slaColors[ticket.slaStatus] || 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {ticket.slaStatus || 'Not Available'}
                  </span>
                </div>
              </div>
            </section>

            {/* CUSTOMER AND ASSIGNMENT DETAILS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                title="Ticket Information"
                subtitle="Customer and assignment details."
                icon="♙"
              />

              <div className="mt-5 divide-y divide-slate-100">
                <Info
                  label="Customer ID"
                  value={ticket.customerId}
                />
                <Info
                  label="Category ID"
                  value={ticket.categoryId}
                />
                <Info
                  label="Assigned Agent"
                  value={ticket.assignedAgentId || 'Unassigned'}
                />
                <Info
                  label="Created At"
                  value={formatDate(ticket.createdAt)}
                />
              </div>
            </section>
          </aside>
        </div>

        <footer className="py-6 text-center text-[11px] text-slate-400">
          SupportAI · Agent Workspace
        </footer>
      </main>
    </div>
  )
}

// ==================================================
// EXPANDABLE AI SECTION
// ==================================================
function AiAccordion({
  title,
  description,
  icon,
  open,
  onToggle,
  children
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 p-3 text-left transition ${
          open ? 'bg-indigo-50/70' : 'bg-white hover:bg-slate-50'
        }`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-base font-bold text-indigo-700">
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-slate-800">
            {title}
          </p>
          <p className="mt-0.5 text-[10px] leading-4 text-slate-500">
            {description}
          </p>
        </div>

        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm text-slate-500 transition ${
            open ? 'rotate-180 bg-indigo-100 text-indigo-700' : 'bg-slate-100'
          }`}
        >
         ⌄
        </span>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-3 sm:p-4">
          {children}
        </div>
      )}
    </div>
  )
}

// ==================================================
// AI RESULT PANEL
// ==================================================
function AiPanel({
  title,
  description,
  buttonText,
  loadingText,
  loading,
  error,
  result,
  onRun,
  onCopy,
  accent
}) {
  const styles = {
    violet: {
      icon: 'bg-violet-100 text-violet-700',
      button: 'bg-violet-600 hover:bg-violet-700',
      loading: 'bg-violet-50 text-violet-700'
    },
    blue: {
      icon: 'bg-blue-100 text-blue-700',
      button: 'bg-blue-600 hover:bg-blue-700',
      loading: 'bg-blue-50 text-blue-700'
    },
    orange: {
      icon: 'bg-orange-100 text-orange-700',
      button: 'bg-orange-600 hover:bg-orange-700',
      loading: 'bg-orange-50 text-orange-700'
    }
  }

  const style = styles[accent] || styles.violet

  return (
    <div>
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base ${style.icon}`}>
          ✦
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-extrabold text-slate-900">
            {title}
          </h3>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRun}
        disabled={loading}
        className={`mt-3 w-full rounded-lg px-3 py-2.5 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${style.button}`}
      >
        {loading ? 'Please wait...' : `✦ ${buttonText}`}
      </button>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className={`mt-3 flex items-center gap-2 rounded-lg p-3 text-xs font-medium ${style.loading}`}>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {loadingText}
        </div>
      )}

      {result && !loading && (
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-600">
              AI Result
            </p>
            <button
              type="button"
              onClick={onCopy}
              className="text-[10px] font-bold text-indigo-700 hover:underline"
            >
              Copy
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto p-3">
            <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-6 text-slate-600">
              {result}
            </pre>
          </div>
        </div>
      )}

      {!result && !loading && !error && (
        <div className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3 text-center">
          <p className="text-[10px] leading-5 text-slate-400">
            Generate a result to see AI recommendations here.
          </p>
        </div>
      )}
    </div>
  )
}

// ==================================================
// SECTION HEADING
// ==================================================
function SectionHeading({ title, subtitle, icon }) {
  return (
    <div className="flex items-start gap-3 p-5 sm:p-6">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-base font-bold text-indigo-700">
        {icon}
      </div>

      <div className="min-w-0">
        <h2 className="text-sm font-extrabold text-slate-900">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {subtitle}
        </p>
      </div>
    </div>
  )
}

// ==================================================
// SLA DEADLINE CARD
// ==================================================
function DeadlineCard({ label, value, icon }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-indigo-600">{icon}</span>
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
          {label}
        </p>
      </div>
      <p className="mt-2 break-words text-xs font-bold leading-5 text-slate-700">
        {value}
      </p>
    </div>
  )
}

// ==================================================
// INFO ITEM
// ==================================================
function Info({ label, value }) {
  return (
    <div className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="break-words text-xs font-bold text-slate-700">
        {value ?? '-'}
      </p>
    </div>
  )
}

// ==================================================
// DATE FORMATTER
// ==================================================
function formatDate(value) {
  return value
    ? new Date(value).toLocaleString()
    : '-'
}

export default AgentTicketDetails
