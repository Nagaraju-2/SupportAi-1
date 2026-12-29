
import NotificationCenter from '../components/NotificationCenter'
import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

function AgentDashboard() {
  const { user, logout } = useAuth()
  const location = useLocation()

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [slaFilter, setSlaFilter] = useState('ALL')

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const loadTickets = useCallback(async (initial = false) => {
    try {
      if (initial) setLoading(true)
      else setRefreshing(true)

      setError('')

      const response = await api.get('/tickets')
      setTickets(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      console.error(err)
      setError(err.response?.data?.message || 'Unable to load tickets.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadTickets(true)
  }, [loadTickets])

  useEffect(() => {
    setMobileSidebarOpen(false)
    setProfileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handleEscape = event => {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false)
        setProfileMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  const toggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setDesktopSidebarOpen(previous => !previous)
    } else {
      setMobileSidebarOpen(previous => !previous)
    }
  }

  const agentId = user?.id ?? user?.userId

  const myTickets = useMemo(() => {
    if (agentId == null) return tickets

    return tickets.filter(ticket =>
      Number(ticket.assignedAgentId) === Number(agentId)
    )
  }, [tickets, agentId])

  const counts = useMemo(() => ({
    total: myTickets.length,
    open: myTickets.filter(t => t.status === 'OPEN').length,
    progress: myTickets.filter(t => t.status === 'IN_PROGRESS').length,
    resolved: myTickets.filter(t => t.status === 'RESOLVED').length,
    closed: myTickets.filter(t => t.status === 'CLOSED').length,
    breached: myTickets.filter(t => t.slaStatus === 'BREACHED').length,
    warning: myTickets.filter(t => t.slaStatus === 'WARNING').length,
    onTrack: myTickets.filter(t => t.slaStatus === 'ON_TRACK').length
  }), [myTickets])

  const filteredTickets = useMemo(() => {
    return myTickets.filter(ticket => {
      const term = search.toLowerCase()

      const matchesSearch =
        (ticket.ticketNumber || '').toLowerCase().includes(term) ||
        (ticket.subject || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'ALL' || ticket.status === statusFilter

      const matchesPriority =
        priorityFilter === 'ALL' || ticket.priority === priorityFilter

      const matchesSla =
        slaFilter === 'ALL' || ticket.slaStatus === slaFilter

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesSla
      )
    })
  }, [myTickets, search, statusFilter, priorityFilter, slaFilter])

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', {
        refreshToken: user?.refreshToken
      })
    } catch (err) {
      console.error('Logout request failed:', err)
    } finally {
      logout()
    }
  }

  const statusStyle = {
    OPEN: 'bg-blue-50 text-blue-700 ring-blue-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-amber-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    CLOSED: 'bg-slate-100 text-slate-600 ring-slate-200'
  }

  const slaStyle = {
    ON_TRACK: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    WARNING: 'bg-amber-50 text-amber-700 ring-amber-200',
    BREACHED: 'bg-rose-50 text-rose-700 ring-rose-200'
  }

  const priorityStyle = {
    LOW: 'bg-slate-100 text-slate-600',
    MEDIUM: 'bg-blue-50 text-blue-700',
    HIGH: 'bg-orange-50 text-orange-700',
    CRITICAL: 'bg-rose-50 text-rose-700'
  }

  const avatarLetter = (user?.name || 'A').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/40 to-indigo-50/50 text-slate-800">

      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/70 bg-white/85 shadow-sm shadow-violet-100/40 backdrop-blur-2xl">
        <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xl text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            >
              ☰
            </button>

            <Link to="/agent" className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-violet-200">
                S
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  SupportAI
                </h1>
                <p className="hidden text-xs font-medium text-slate-500 sm:block">
                  Agent Workspace
                </p>
              </div>
            </Link>
          </div>

          {/* Search */}
          <div className="hidden max-w-md flex-1 md:block">
            <div className="relative mx-auto w-full max-w-sm">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search your tickets..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />
            </div>
          </div>

          {/* Right side */}
          <div className="flex shrink-0 items-center gap-3">

            <NotificationCenter />

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(previous => !previous)}
                className="flex items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-violet-100 hover:bg-violet-50/70 sm:px-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-violet-200">
                  {avatarLetter}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-slate-800">
                    {user?.name || 'Agent'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Support Agent
                  </p>
                </div>

                <span className="hidden text-xs text-slate-400 sm:block">
                  ▼
                </span>
              </button>

              {profileMenuOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close profile menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setProfileMenuOpen(false)}
                  />

                  <div className="absolute right-0 top-full z-50 mt-3 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-200/70">
                    <div className="border-b border-slate-100 px-3 py-3">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {user?.name || 'Agent'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Support Agent
                      </p>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
                    >
                      <span>👤</span>
                      My Profile
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <span>↪</span>
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile search */}
        <div className="px-4 pb-3 md:hidden">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              ⌕
            </span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search your tickets..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-11 pr-4 text-sm outline-none focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-76px)]">

        {/* Mobile overlay */}
        {mobileSidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 top-[76px] z-30 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`
            fixed bottom-0 left-0 top-[76px] z-40
            w-[250px] overflow-y-auto border-r border-white/70
            bg-white/75 p-4 shadow-xl shadow-violet-100/40
            backdrop-blur-2xl transition-all duration-300
            lg:sticky lg:top-[76px] lg:z-20 lg:h-[calc(100vh-76px)]
            lg:shadow-none
            ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            ${
              desktopSidebarOpen
                ? 'lg:w-[250px] lg:translate-x-0 lg:p-4'
                : 'lg:w-0 lg:translate-x-0 lg:overflow-hidden lg:border-r-0 lg:p-0'
            }
          `}
        >
          <div className="mb-7 px-3 pt-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Agent Workspace
            </p>
          </div>

          <nav className="space-y-2">

            <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Main Menu
            </p>

            <Link
              to="/agent"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition"
            >
              <span className="text-lg">▦</span>
              Dashboard
            </Link>

            <a
              href="#assigned-tickets"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700"
            >
              <span className="text-lg">🎫</span>
              My Assigned Tickets
            </a>

            <a
              href="#sla-overview"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700"
            >
              <span className="text-lg">⏱</span>
              SLA Overview
            </a>

            <div className="my-6 border-t border-slate-200/70" />

            <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Account
            </p>

            <Link
              to="/profile"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:translate-x-1 hover:bg-violet-50 hover:text-violet-700"
            >
              <span className="text-lg">👤</span>
              My Profile
            </Link>
          </nav>

          {/* Sidebar bottom */}
          <div className="mt-8 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
              ✨
            </div>

            <p className="text-sm font-bold text-slate-800">
              SupportAI Agent
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Stay on top of your assigned tickets and service levels.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <span className="text-lg">↪</span>
            Logout
          </button>

          <div className="mt-5 border-t border-slate-200/70 px-3 pt-4">
            <p className="text-xs text-slate-400">
              SupportAI · Agent Portal
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 px-4 py-7 sm:px-6 lg:px-8 xl:px-10">

          {/* Welcome section */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-sm font-semibold text-violet-600">
                Agent Workspace
              </p>

              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Welcome back, {user?.name || 'Agent'} 👋
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Manage your assigned customer support tickets.
              </p>
            </div>

            <button
              onClick={() => loadTickets(false)}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>↻</span>
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>

          {/* Ticket statistics */}
          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              title="My Tickets"
              value={counts.total}
              icon="🎫"
              color="from-violet-500 to-indigo-500"
            />

            <StatCard
              title="Open Tickets"
              value={counts.open}
              icon="📩"
              color="from-blue-500 to-cyan-500"
            />

            <StatCard
              title="In Progress"
              value={counts.progress}
              icon="⚙️"
              color="from-amber-400 to-orange-500"
            />

            <StatCard
              title="Resolved"
              value={counts.resolved}
              icon="✓"
              color="from-emerald-400 to-green-500"
            />

            <StatCard
              title="Closed"
              value={counts.closed}
              icon="🔒"
              color="from-slate-400 to-slate-600"
            />
          </div>

          {/* SLA overview */}
          <section
            id="sla-overview"
            className="mb-8 scroll-mt-28 rounded-2xl border border-white/80 bg-white/80 p-5 shadow-lg shadow-violet-100/40 backdrop-blur-xl sm:p-6"
          >
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-xl">
                  ⏱
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    SLA Overview
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Monitor the SLA condition of your assigned tickets.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <SlaCard
                title="On Track"
                value={counts.onTrack}
                color="text-emerald-700"
                background="bg-emerald-50"
                icon="✓"
              />

              <SlaCard
                title="Warning"
                value={counts.warning}
                color="text-amber-700"
                background="bg-amber-50"
                icon="!"
              />

              <SlaCard
                title="Breached"
                value={counts.breached}
                color="text-rose-700"
                background="bg-rose-50"
                icon="⚠"
              />
            </div>
          </section>

          {/* Assigned tickets */}
          <section
            id="assigned-tickets"
            className="scroll-mt-28 overflow-hidden rounded-2xl border border-white/80 bg-white/85 shadow-lg shadow-violet-100/40 backdrop-blur-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-xl">
                    🎫
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      My Assigned Tickets
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      Search and manage your assigned tickets.
                    </p>
                  </div>
                </div>
              </div>

              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
                {filteredTickets.length} Tickets
              </span>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/50 p-5 sm:grid-cols-2 xl:grid-cols-4 sm:p-6">

              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  ⌕
                </span>

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search tickets..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600 outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
              >
                <option value="ALL">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600 outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
              >
                <option value="ALL">All priorities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <select
                value={slaFilter}
                onChange={e => setSlaFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600 outline-none transition focus:border-violet-300 focus:ring-4 focus:ring-violet-100"
              >
                <option value="ALL">All SLA statuses</option>
                <option value="ON_TRACK">On Track</option>
                <option value="WARNING">Warning</option>
                <option value="BREACHED">Breached</option>
              </select>
            </div>

            {error && (
              <div className="mx-5 mt-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6">
                {error}
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50/80">
                  <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Ticket</th>
                    <th className="px-5 py-4">Subject</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">SLA</th>
                    <th className="px-5 py-4">Created</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="p-12 text-center">
                        <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-violet-100 border-t-violet-600" />
                        <p className="text-sm font-medium text-slate-500">
                          Loading tickets...
                        </p>
                      </td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-12 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-2xl">
                          🎫
                        </div>
                        <p className="font-semibold text-slate-700">
                          No tickets found
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          Try changing your search or filters.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map(ticket => (
                      <tr
                        key={ticket.id}
                        className="transition hover:bg-violet-50/40"
                      >
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="font-bold text-violet-700">
                            {ticket.ticketNumber}
                          </span>
                        </td>

                        <td className="max-w-[240px] px-5 py-4">
                          <p className="truncate text-sm font-semibold text-slate-700">
                            {ticket.subject}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${priorityStyle[ticket.priority] || 'bg-slate-100 text-slate-600'}`}>
                            {ticket.priority || '-'}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${statusStyle[ticket.status] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                            {ticket.status?.replace('_', ' ') || '-'}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${slaStyle[ticket.slaStatus] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
                            {ticket.slaStatus
                              ? ticket.slaStatus.replace('_', ' ')
                              : 'N/A'}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                          {ticket.createdAt
                            ? new Date(ticket.createdAt).toLocaleDateString()
                            : '-'}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <Link
                            to={`/agent/tickets/${ticket.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                          >
                            View Ticket
                            <span>→</span>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4 text-xs text-slate-500 sm:px-6">
              <span>
                Showing {filteredTickets.length} of {myTickets.length} assigned tickets
              </span>
              <span className="font-medium text-slate-400">
                SupportAI Agent Workspace
              </span>
            </div>
          </section>

          <footer className="py-7 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} SupportAI. Agent Workspace.
          </footer>
        </main>
      </div>
    </div>
  )
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/80 bg-white/85 p-5 shadow-lg shadow-violet-100/30 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-100/60">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {title}
        </p>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-lg text-white shadow-md`}>
          {icon}
        </div>
      </div>

      <p className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <div className={`absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r ${color}`} />
    </div>
  )
}

function SlaCard({ title, value, color, background, icon }) {
  return (
    <div className={`rounded-2xl ${background} p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-600">
          {title}
        </p>

        <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-white/80 text-lg ${color}`}>
          {icon}
        </div>
      </div>

      <p className={`mt-4 text-3xl font-extrabold ${color}`}>
        {value}
      </p>

      <p className="mt-1 text-xs font-medium text-slate-500">
        Assigned tickets
      </p>
    </div>
  )
}

export default AgentDashboard
