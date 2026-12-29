
import { useState } from 'react'
import api from '../services/api'

function AiTicketAnalysis({ ticketId }) {
  const [analysis, setAnalysis] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const analyzeTicket = async () => {
    if (!ticketId || !Number.isFinite(Number(ticketId))) {
      setError('Invalid ticket ID. Please refresh the page.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setAnalysis('')
      setCopied(false)

      const response = await api.post(
        `/ai/tickets/${ticketId}/analyze`
      )

      setAnalysis(response.data.answer || '')
    } catch (err) {
      console.error('AI Ticket Analysis Error:', err)

      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Unable to analyze this ticket. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const copyAnalysis = async () => {
    try {
      await navigator.clipboard.writeText(analysis)
      setCopied(true)

      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Copy analysis failed:', err)
      setError('Unable to copy the analysis.')
    }
  }

  return (
    <section className="rounded-xl bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            AI Ticket Analysis
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Analyze ticket details and conversation using SupportAI.
          </p>
        </div>

        <button
          type="button"
          onClick={analyzeTicket}
          disabled={loading || !ticketId}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {loading ? 'Analyzing...' : 'Analyze with AI'}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-5 rounded-lg bg-indigo-50 p-4 text-sm text-indigo-700">
          SupportAI is analyzing the ticket and conversation...
        </div>
      )}

      {analysis && !loading && (
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-gray-800">
              Analysis Result
            </h3>

            <button
              type="button"
              onClick={copyAnalysis}
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              {copied ? 'Copied!' : 'Copy Analysis'}
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-gray-800">
              {analysis}
            </pre>
          </div>

          <p className="mt-3 text-xs leading-5 text-gray-500">
            AI recommendations are suggestions. Review them before
            taking action or replying to the support team.
          </p>
        </div>
      )}
    </section>
  )
}

export default AiTicketAnalysis
