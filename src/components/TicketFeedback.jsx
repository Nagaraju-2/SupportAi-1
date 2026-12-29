
import { useEffect, useState } from 'react'
import api from '../services/api'

function TicketFeedback({ ticketId }) {
  const [feedback, setFeedback] = useState(null)
  const [rating, setRating] = useState(3)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const ratingOptions = [
    { value: 1, emoji: '😠', label: 'Very poor' },
    { value: 2, emoji: '🙁', label: 'Poor' },
    { value: 3, emoji: '😐', label: 'Average' },
    { value: 4, emoji: '🙂', label: 'Good' },
    { value: 5, emoji: '🤩', label: 'Excellent' }
  ]

  const selectedRating = ratingOptions.find(
    option => option.value === Number(rating)
  )

  useEffect(() => {
    let active = true

    async function loadFeedback() {
      try {
        setLoading(true)
        setError('')

        const response = await api.get('/feedback/my')

        if (!active) return

        const items = Array.isArray(response.data) ? response.data : []

        const existing = items.find(
          item => Number(item.ticketId) === Number(ticketId)
        )

        if (existing) {
          setFeedback(existing)
          setRating(Number(existing.rating))
          setComment(existing.comment || '')
        } else {
          setFeedback(null)
          setRating(3)
          setComment('')
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            'Unable to load feedback.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFeedback()

    return () => {
      active = false
    }
  }, [ticketId])

  async function handleSubmit(e) {
    e.preventDefault()

    if (saving) return

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      rating: Number(rating),
      comment: comment.trim()
    }

    try {
      let response

      if (feedback) {
        response = await api.put(`/feedback/${feedback.id}`, payload)
        setNotice('Your feedback has been updated successfully.')
      } else {
        response = await api.post(
          `/feedback/tickets/${ticketId}`,
          payload
        )
        setNotice('Thank you! Your feedback has been submitted.')
      }

      setFeedback(response.data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit feedback.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-3 text-xs text-slate-500">
        Loading feedback...
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">

      {/* RATING */}
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-800">
              How was your experience?
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Select a rating
            </p>
          </div>

          <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-purple-100 bg-white shadow-sm">
            <span className="text-lg leading-none">
              {selectedRating?.emoji}
            </span>
            <span className="mt-1 text-[10px] font-bold text-purple-700">
              {rating}/5
            </span>
          </div>
        </div>

        <div className="mt-3 px-1">
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={rating}
            onChange={e => setRating(Number(e.target.value))}
            aria-label="Customer experience rating"
            className="h-2 w-full cursor-pointer appearance-none rounded-full accent-purple-600"
            style={{
              background: `linear-gradient(to right, #7c3aed ${(Number(rating) - 1) * 25}%, #e2e8f0 ${(Number(rating) - 1) * 25}%)`
            }}
          />

          <div className="mt-2 flex justify-between">
            {ratingOptions.map(option => (
              <button
                key={option.value}
                type="button"
                onClick={() => setRating(option.value)}
                aria-label={`Rate ${option.value}: ${option.label}`}
                aria-pressed={Number(rating) === option.value}
                className={`flex flex-col items-center gap-1 rounded-md px-1 py-1 transition ${
                  Number(rating) === option.value
                    ? 'scale-110 text-purple-700'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <span className="text-lg">{option.emoji}</span>
                <span className={`text-[10px] font-bold ${
                  Number(rating) === option.value
                    ? 'text-purple-700'
                    : 'text-slate-400'
                }`}>
                  {option.value}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-2 text-center text-xs font-semibold text-purple-700">
          {selectedRating?.label}
        </p>
      </div>

      {/* COMMENTS */}
      <div>
        <label className="mb-1.5 block text-xs font-bold text-slate-800">
          Additional comments
          <span className="ml-1 font-normal text-slate-400">
            (optional)
          </span>
        </label>

        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Tell us what went well or what we can improve..."
          className="w-full resize-y rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-50"
        />

        <p className="mt-1 text-right text-[10px] text-slate-400">
          {comment.length}/2000
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-600">
          {error}
        </p>
      )}

      {/* SUCCESS */}
      {notice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-700">
          {notice}
        </p>
      )}

      {/* SUBMIT */}
      <div className="space-y-2">
        <p className="text-[11px] leading-4 text-slate-500">
          {feedback
            ? 'You can update your feedback anytime.'
            : 'Your feedback helps us improve our support.'}
        </p>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving
            ? 'Saving...'
            : feedback
              ? 'Update Feedback'
              : 'Submit Feedback'}
        </button>
      </div>
    </form>
  )
}

export default TicketFeedback
