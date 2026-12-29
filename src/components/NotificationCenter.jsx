
import { useCallback, useEffect, useState } from 'react'
import api from '../services/api'

function NotificationCenter() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    try {
      const [notificationResult, countResult] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/unread-count'),
      ])

      const items = Array.isArray(notificationResult.data)
        ? notificationResult.data
        : []

      setNotifications(items)

      const count = Number(countResult.data)

      setUnreadCount(
        Number.isFinite(count)
          ? count
          : items.filter((notification) => !notification.isRead).length
      )

      setError('')
    } catch (err) {
      console.error('Notification loading failed:', err)
      setError('Unable to load notifications.')
    }
  }, [])

  useEffect(() => {
    loadNotifications()

    const interval = setInterval(loadNotifications, 30000)

    return () => clearInterval(interval)
  }, [loadNotifications])

  const toggleNotifications = async () => {
    const nextState = !isOpen
    setIsOpen(nextState)

    if (nextState) {
      setLoading(true)
      await loadNotifications()
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId) => {
    try {
      const response = await api.put(
        `/notifications/${notificationId}/read`
      )

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? response.data : item
        )
      )

      setUnreadCount((current) => Math.max(0, current - 1))
    } catch (err) {
      console.error(err)

      setError(
        err.response?.data?.message ||
        'Could not mark notification as read.'
      )
    }
  }

  const formatDate = (date) => {
    if (!date) return ''

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return ''

    return parsedDate.toLocaleString()
  }

  return (
    <div className="relative">
      {/* NOTIFICATION BELL */}

      <button
        type="button"
        onClick={toggleNotifications}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
        }
        aria-expanded={isOpen}
        className={`
          relative flex h-11 w-11 items-center justify-center
          rounded-xl border transition-all duration-200
          ${
            isOpen
              ? 'border-violet-200 bg-violet-50 text-violet-700'
              : 'border-transparent bg-white text-slate-600 hover:border-slate-200 hover:bg-violet-50 hover:text-violet-700'
          }
        `}
      >
        {/* BELL SVG */}

        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[22px] w-[22px]"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {/* GLOWING RED DOT */}

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />

            <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)]" />
          </span>
        )}
      </button>

      {/* NOTIFICATION DROPDOWN */}

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 z-50 mt-3 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl shadow-slate-300/50 sm:w-96">
            {/* HEADER */}

            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50 px-4 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900">
                    Notifications
                  </h3>

                  {unreadCount > 0 && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {unreadCount} unread notifications
                </p>
              </div>

              <button
                type="button"
                onClick={loadNotifications}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-white disabled:opacity-50"
              >
                ↻ Refresh
              </button>
            </div>

            {/* ERROR */}

            {error && (
              <p className="border-b border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600">
                {error}
              </p>
            )}

            {/* NOTIFICATION LIST */}

            <div className="max-h-96 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-3 border-violet-100 border-t-violet-600" />

                  <p className="text-sm text-slate-500">
                    Loading notifications...
                  </p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
                    🔔
                  </div>

                  <h4 className="text-sm font-bold text-slate-800">
                    You're all caught up!
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    No notifications at the moment.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`
                      border-b border-slate-100 px-4 py-4
                      last:border-b-0 transition
                      ${
                        notification.isRead
                          ? 'bg-white'
                          : 'bg-violet-50/70'
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          {!notification.isRead && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-600" />
                          )}

                          <p className="text-sm font-bold text-slate-800">
                            {notification.title}
                          </p>
                        </div>

                        <p className="mt-1 break-words text-sm leading-5 text-slate-600">
                          {notification.message}
                        </p>

                        <p className="mt-2 text-[10px] font-medium text-slate-400">
                          {notification.type || 'Notification'}
                          {notification.createdAt
                            ? ` · ${formatDate(notification.createdAt)}`
                            : ''}
                        </p>

                        {notification.ticketId && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Ticket ID: {notification.ticketId}
                          </p>
                        )}
                      </div>

                      {!notification.isRead && (
                        <button
                          type="button"
                          onClick={() => markAsRead(notification.id)}
                          className="shrink-0 text-[11px] font-bold text-violet-700 hover:text-violet-900 hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* FOOTER */}

            <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
              <p className="text-center text-[10px] text-slate-400">
                Notifications refresh automatically every 30 seconds.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default NotificationCenter
