
import NotificationCenter from '../components/NotificationCenter'
import AdminAssignments from './AdminAssignments'
import AdminAIInsights from './AdminAIInsights'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const sections = [
  'Overview',
  'Tickets',
  'Users',
  'Categories',
  'SLA Policies',
  'FAQs',
  'Feedback',
  'Audit Logs',
  'Reports',
  'Agent Performance',
  'AI Insights'
]

const sectionIcons = {
  Overview: '▦',
  Tickets: '▤',
  Users: '♙',
  Categories: '▣',
  'SLA Policies': '◷',
  FAQs: '?',
  Feedback: '☆',
  'Audit Logs': '◴',
  Reports: '▥',
  'Agent Performance': '♧',
  'AI Insights': '✦'
}

function AdminDashboard() {
  const { user, logout } = useAuth()

  const [section, setSection] = useState('Overview')
  const [overview, setOverview] = useState(null)
  const [tickets, setTickets] = useState([])
  const [users, setUsers] = useState([])
  const [categories, setCategories] = useState([])
  const [policies, setPolicies] = useState([])
  const [faqs, setFaqs] = useState([])
  const [feedback, setFeedback] = useState([])
  const [auditLogs, setAuditLogs] = useState([])

  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [showAssignments, setShowAssignments] = useState(false)

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: ''
  })

  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: ''
  })

  const [policyForm, setPolicyForm] = useState({
    priority: 'MEDIUM',
    firstResponseMinutes: 60,
    resolutionMinutes: 1440,
    warningBeforeMinutes: 30,
    active: true
  })

  const loadSection = useCallback(async (target = section) => {
    setLoading(true)
    setError('')
    setNotice('')

    try {
      if (target === 'Overview') {
        const response = await api.get('/analytics/overview')
        setOverview(response.data)
      }

      if (target === 'Tickets') {
        const response = await api.get('/tickets')
        setTickets(Array.isArray(response.data) ? response.data : [])
      }

      if (target === 'Users') {
        const response = await api.get('/users?page=0&size=100')
        setUsers(response.data?.content || [])
      }

      if (target === 'Categories') {
        const response = await api.get('/categories/all')
        setCategories(Array.isArray(response.data) ? response.data : [])
      }

      if (target === 'SLA Policies') {
        const response = await api.get('/sla-policies')
        setPolicies(Array.isArray(response.data) ? response.data : [])
      }

      if (target === 'FAQs') {
        const response = await api.get('/faqs/all')
        setFaqs(Array.isArray(response.data) ? response.data : [])
      }

      if (target === 'Feedback') {
        const response = await api.get('/feedback/admin/all')
        setFeedback(Array.isArray(response.data) ? response.data : [])
      }

      if (target === 'Audit Logs') {
        const response = await api.get('/audit-logs?page=0&size=50')
        setAuditLogs(response.data?.content || [])
      }

      if (target === 'Reports') {
        const results = await Promise.allSettled([
          api.get('/tickets'),
          api.get('/users?page=0&size=100'),
          api.get('/feedback/admin/all'),
          api.get('/audit-logs?page=0&size=50')
        ])

        const [ticketResult, userResult, feedbackResult, auditResult] = results

        if (ticketResult.status === 'fulfilled') {
          setTickets(Array.isArray(ticketResult.value.data) ? ticketResult.value.data : [])
        }

        if (userResult.status === 'fulfilled') {
          setUsers(userResult.value.data?.content || [])
        }

        if (feedbackResult.status === 'fulfilled') {
          setFeedback(Array.isArray(feedbackResult.value.data) ? feedbackResult.value.data : [])
        }

        if (auditResult.status === 'fulfilled') {
          setAuditLogs(auditResult.value.data?.content || [])
        }

        if (results.some(result => result.status === 'rejected')) {
          setError('Some report data could not be loaded. Check the failed API requests.')
        }
      }

      if (target === 'Agent Performance' || target === 'AI Insights') {
        const [ticketResponse, userResponse] = await Promise.all([
          api.get('/tickets'),
          api.get('/users?page=0&size=100')
        ])

        setTickets(Array.isArray(ticketResponse.data) ? ticketResponse.data : [])
        setUsers(userResponse.data?.content || [])
      }
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        `Unable to load ${target}. Check the backend response.`
      )
    } finally {
      setLoading(false)
    }
  }, [section])

  useEffect(() => {
    loadSection(section)
  }, [section, loadSection])

  useEffect(() => {
    const handleEscape = event => {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false)
        setDesktopSidebarOpen(false)
        setProfileMenuOpen(false)
        setShowAssignments(false)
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

  const changeSection = name => {
    setSection(name)
    setSearch('')
    setMobileSidebarOpen(false)
  }

  const handleLogout = async () => {
    setProfileMenuOpen(false)
    setMobileSidebarOpen(false)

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

  const updateTicketStatus = async (ticketId, status) => {
    try {
      await api.patch(`/tickets/${ticketId}/status`, { status })
      setNotice('Ticket status updated.')
      await loadSection('Tickets')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update ticket.')
    }
  }

  const updateUserStatus = async (id, active) => {
    try {
      await api.patch(`/users/${id}/status`, { active })
      setNotice('User status updated.')
      await loadSection('Users')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update user.')
    }
  }

  const updateUserRole = async (id, currentRoles, newRole) => {
    try {
      const roles = currentRoles.includes(newRole)
        ? currentRoles.filter(role => role !== newRole)
        : [...currentRoles, newRole]

      if (roles.length === 0) {
        setError('A user must have at least one role.')
        return
      }

      await api.put(`/users/${id}/roles`, { roles })
      setNotice('User roles updated.')
      await loadSection('Users')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update roles.')
    }
  }

  const createCategory = async e => {
    e.preventDefault()

    try {
      await api.post('/categories', categoryForm)
      setCategoryForm({ name: '', description: '' })
      setNotice('Category created.')
      await loadSection('Categories')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create category.')
    }
  }

  const updateCategory = async (id, form) => {
    try {
      await api.put(`/categories/${id}`, form)
      setNotice('Category updated successfully.')
      await loadSection('Categories')
      return true
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update category.')
      return false
    }
  }

  const updateFaq = async (id, form) => {
    try {
      await api.put(`/faqs/${id}`, form)
      setNotice('FAQ updated successfully.')
      await loadSection('FAQs')
      return true
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update FAQ.')
      return false
    }
  }

  const deactivateCategory = async id => {
    if (!window.confirm('Deactivate this category?')) return

    try {
      await api.patch(`/categories/${id}/deactivate`)
      setNotice('Category deactivated.')
      await loadSection('Categories')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not deactivate category.')
    }
  }

  const savePolicy = async e => {
    e.preventDefault()

    try {
      await api.post('/sla-policies', {
        ...policyForm,
        firstResponseMinutes: Number(policyForm.firstResponseMinutes),
        resolutionMinutes: Number(policyForm.resolutionMinutes),
        warningBeforeMinutes: Number(policyForm.warningBeforeMinutes)
      })

      setNotice('SLA policy created.')
      await loadSection('SLA Policies')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create SLA policy.')
    }
  }

  const updatePolicy = async (id, policy) => {
    try {
      await api.put(`/sla-policies/${id}`, {
        priority: policy.priority,
        firstResponseMinutes: policy.firstResponseMinutes,
        resolutionMinutes: policy.resolutionMinutes,
        warningBeforeMinutes: policy.warningBeforeMinutes,
        active: !policy.active
      })

      setNotice('SLA policy updated.')
      await loadSection('SLA Policies')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update SLA policy.')
    }
  }

  const createFaq = async e => {
    e.preventDefault()

    try {
      await api.post('/faqs', faqForm)
      setFaqForm({ question: '', answer: '', category: '' })
      setNotice('FAQ created.')
      await loadSection('FAQs')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create FAQ.')
    }
  }

  const updateFaqStatus = async faq => {
    try {
      await api.patch(`/faqs/${faq.id}/status?isActive=${!faq.isActive}`)
      setNotice('FAQ status updated.')
      await loadSection('FAQs')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update FAQ.')
    }
  }

  const deleteFeedback = async id => {
    if (!window.confirm('Delete this feedback?')) return

    try {
      await api.delete(`/feedback/admin/${id}`)
      setNotice('Feedback deleted.')
      await loadSection('Feedback')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete feedback.')
    }
  }

  const filtered = (items, fields) => {
    const term = search.toLowerCase().trim()
    if (!term) return items

    return items.filter(item =>
      fields.some(field =>
        String(item[field] ?? '').toLowerCase().includes(term)
      )
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f8ff] text-slate-800">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
        <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
              aria-label="Toggle sidebar"
              aria-expanded={desktopSidebarOpen || mobileSidebarOpen}
            >
              {mobileSidebarOpen || desktopSidebarOpen ? '✕' : '☰'}
            </button>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-violet-200">
              S
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                SupportAI
              </h1>
              <p className="hidden text-xs font-medium text-slate-500 sm:block">
                Administration Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <NotificationCenter />

            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(previous => !previous)}
                className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-violet-50 sm:px-3"
              >
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 font-bold text-white shadow-md">
                  {user?.profilePicture ? (
                    <img
                      src={user.profilePicture}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (user?.name || 'A').charAt(0).toUpperCase()
                  )}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-slate-800">
                    {user?.name || 'Admin'}
                  </p>
                  <p className="text-xs text-violet-600">Administrator</p>
                </div>

                <span className="hidden text-xs text-slate-500 sm:block">
                  {profileMenuOpen ? '▲' : '▼'}
                </span>
              </button>

              {profileMenuOpen && (
                <>
                  <button
                    aria-label="Close profile menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setProfileMenuOpen(false)}
                  />

                  <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {user?.name || 'Admin'}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user?.email || 'Administrator'}
                      </p>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
                    >
                      <span>♙</span>
                      My Profile
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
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
      </header>

      <div className="mx-auto flex max-w-[1700px]">
        {mobileSidebarOpen && (
          <button
            aria-label="Close sidebar overlay"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 top-[72px] z-30 bg-slate-900/40 lg:hidden"
          />
        )}

        <aside
          className={`
            fixed bottom-0 left-0 top-[72px] z-40
            w-[270px] overflow-y-auto border-r border-slate-200
            bg-white p-4 shadow-xl
            transition-all duration-300 ease-in-out
            ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            lg:sticky lg:top-[72px] lg:z-20 lg:h-[calc(100vh-72px)]
            lg:translate-x-0 lg:shadow-none
            ${desktopSidebarOpen
              ? 'lg:w-[270px] lg:p-4'
              : 'lg:w-0 lg:overflow-hidden lg:border-r-0 lg:p-0'
            }
          `}
        >
          <div className="mb-5 min-w-[238px] rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 p-4 text-white shadow-lg shadow-violet-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-100">
              Admin workspace
            </p>
            <p className="mt-2 text-lg font-bold">Manage SupportAI</p>
            <p className="mt-1 text-xs leading-5 text-violet-100">
              Monitor tickets, users and system activity.
            </p>
          </div>

          <p className="mb-3 min-w-[238px] px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Management
          </p>

          <nav className="flex min-w-[238px] flex-col gap-2">
            {sections.map(item => (
              <button
                key={item}
                onClick={() => changeSection(item)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  section === item
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200'
                    : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/5 text-base">
                  {sectionIcons[item]}
                </span>
                {item}
              </button>
            ))}

            <div className="my-3 border-t border-slate-100" />

            <button
              onClick={() => {
                setShowAssignments(true)
                setMobileSidebarOpen(false)
              }}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-100">
                ⇄
              </span>
              Ticket Assignment
            </button>

            <Link
              to="/profile"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                ♙
              </span>
              My Profile
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50">
                ↪
              </span>
              Logout
            </button>
          </nav>

          <div className="mt-8 min-w-[238px] rounded-xl border border-violet-100 bg-violet-50/70 p-4">
            <p className="text-xs font-bold text-violet-800">SupportAI Admin</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Keep your support workspace organized and running smoothly.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1450px]">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
                  Admin workspace
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                  {section}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Manage and monitor your SupportAI system.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setShowAssignments(true)}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  + Assign Tickets
                </button>

                <button
                  onClick={() => loadSection(section)}
                  disabled={loading}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-200 hover:bg-violet-50 disabled:opacity-50"
                >
                  {loading ? 'Loading...' : '↻ Refresh'}
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <span>{error}</span>
                <button onClick={() => setError('')} className="font-bold">✕</button>
              </div>
            )}

            {notice && (
              <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                <span>{notice}</span>
                <button onClick={() => setNotice('')} className="font-bold">✕</button>
              </div>
            )}

            {loading && section === 'Overview' && !overview ? <Loading /> : null}

            {section === 'Overview' && <OverviewSection overview={overview} />}

            {section === 'Tickets' && (
              <TicketsSection
                tickets={filtered(tickets, ['ticketNumber', 'subject', 'status', 'priority'])}
                search={search}
                setSearch={setSearch}
                updateTicketStatus={updateTicketStatus}
              />
            )}

            {section === 'Users' && (
              <UsersSection
                users={filtered(users, ['name', 'email'])}
                search={search}
                setSearch={setSearch}
                updateUserStatus={updateUserStatus}
                updateUserRole={updateUserRole}
              />
            )}

            {section === 'Categories' && (
              <CategoriesSection
                categories={categories}
                form={categoryForm}
                setForm={setCategoryForm}
                createCategory={createCategory}
                updateCategory={updateCategory}
                deactivateCategory={deactivateCategory}
              />
            )}

            {section === 'SLA Policies' && (
              <SlaSection
                policies={policies}
                form={policyForm}
                setForm={setPolicyForm}
                savePolicy={savePolicy}
                updatePolicy={updatePolicy}
              />
            )}

            {section === 'FAQs' && (
              <FaqSection
                faqs={faqs}
                form={faqForm}
                setForm={setFaqForm}
                createFaq={createFaq}
                updateFaq={updateFaq}
                updateFaqStatus={updateFaqStatus}
              />
            )}

            {section === 'Feedback' && (
              <FeedbackSection feedback={feedback} deleteFeedback={deleteFeedback} />
            )}

            {section === 'Audit Logs' && <AuditSection logs={auditLogs} />}

            {section === 'Reports' && (
              <ReportsSection
                tickets={tickets}
                users={users}
                feedback={feedback}
                auditLogs={auditLogs}
              />
            )}

            {section === 'Agent Performance' && (
              <AgentPerformanceSection tickets={tickets} users={users} />
            )}

            {section === 'AI Insights' && (
              <AdminAIInsights tickets={tickets} users={users} />
            )}
          </div>
        </main>
      </div>

      {showAssignments && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-5"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setShowAssignments(false)
          }}
        >
          <div className="relative flex max-h-[95vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl bg-[#f7f8ff] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Ticket Assignment
                </h2>
                <p className="text-xs text-slate-500">
                  Assign tickets to support agents.
                </p>
              </div>

              <button
                onClick={() => setShowAssignments(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                aria-label="Close ticket assignment"
              >
                ✕
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
              <AdminAssignments embedded />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* Dashboard sections and helper components */

function OverviewSection({ overview }) {
  if (!overview) return <Loading />

  const status = overview.statusCounts || []
  const priority = overview.priorityCounts || []
  const sla = overview.slaCounts || []
  const assignments = overview.assignmentStats || {}
  const feedback = overview.feedbackStats || {}

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Total Tickets" value={overview.totalTickets ?? 0} icon="▤" />
        <Stat title="Assigned Tickets" value={assignments.assignedTickets ?? 0} icon="↗" />
        <Stat title="Unassigned Tickets" value={assignments.unassignedTickets ?? 0} icon="◷" />
        <Stat title="Average Feedback" value={feedback.averageRating ?? 0} icon="☆" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Tickets by Status"><Distribution rows={status} /></Panel>
        <Panel title="Tickets by Priority"><Distribution rows={priority} /></Panel>
        <Panel title="SLA Status"><Distribution rows={sla} /></Panel>
        <Panel title="Customer Feedback">
          <div className="grid grid-cols-2 gap-4">
            <Metric label="Total Feedback" value={feedback.totalFeedback ?? 0} />
            <Metric label="Average Rating" value={`${feedback.averageRating ?? 0} / 5`} />
            <Metric label="Lowest Rating" value={feedback.lowestRating ?? '-'} />
            <Metric label="Highest Rating" value={feedback.highestRating ?? '-'} />
          </div>
        </Panel>
      </div>
    </div>
  )
}

function TicketsSection({ tickets, search, setSearch, updateTicketStatus }) {
  return (
    <Panel title="All System Tickets">
      <Search value={search} onChange={setSearch} />
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-violet-50 text-slate-600">
            <tr>
              {['Ticket Number', 'Subject', 'Customer', 'Agent', 'Priority', 'Status', 'Created'].map(x => (
                <th key={x} className="p-3 font-semibold">{x}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map(ticket => (
              <tr key={ticket.id} className="transition hover:bg-violet-50/40">
                <td className="p-3 font-semibold text-violet-700">{ticket.ticketNumber}</td>
                <td className="p-3 font-medium text-slate-700">{ticket.subject}</td>
                <td className="p-3">{ticket.customerId}</td>
                <td className="p-3">{ticket.assignedAgentId ?? 'Unassigned'}</td>
                <td className="p-3"><StatusBadge value={ticket.priority} /></td>
                <td className="p-3">
                  <select
                    value={ticket.status}
                    onChange={e => updateTicketStatus(ticket.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-xs font-semibold outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </td>
                <td className="p-3 text-slate-500">{date(ticket.createdAt)}</td>
              </tr>
            ))}
            {tickets.length === 0 && <EmptyRow columns={7} />}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function UsersSection({ users, search, setSearch, updateUserStatus, updateUserRole }) {
  return (
    <Panel title="User Management">
      <Search value={search} onChange={setSearch} />
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-violet-50 text-slate-600">
            <tr>
              {['User', 'Email', 'Roles', 'Status', 'Change Role', 'Action'].map(x => (
                <th key={x} className="p-3 font-semibold">{x}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(person => (
              <tr key={person.id} className="transition hover:bg-violet-50/40">
                <td className="p-3 font-semibold text-slate-800">{person.name}</td>
                <td className="p-3 text-slate-600">{person.email}</td>
                <td className="p-3">{(person.roles || []).join(', ')}</td>
                <td className="p-3"><StatusBadge value={person.active ? 'Active' : 'Inactive'} /></td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {['ROLE_CUSTOMER', 'ROLE_AGENT', 'ROLE_ADMIN'].map(role => (
                      <button
                        key={role}
                        onClick={() => updateUserRole(person.id, person.roles || [], role)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          person.roles?.includes(role)
                            ? 'border-violet-300 bg-violet-50 text-violet-700'
                            : 'border-slate-200 text-slate-500 hover:border-violet-200 hover:bg-violet-50'
                        }`}
                      >
                        {person.roles?.includes(role) ? '✓ ' : '+ '}
                        {role.replace('ROLE_', '')}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="p-3">
                  <button
                    onClick={() => updateUserStatus(person.id, !person.active)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      person.active
                        ? 'border-red-200 text-red-600 hover:bg-red-50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    {person.active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && <EmptyRow columns={6} />}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Role buttons add or remove that role. Be careful when changing administrator roles.
      </p>
    </Panel>
  )
}

function CategoriesSection({ categories, form, setForm, createCategory, updateCategory, deactivateCategory }) {
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)

  const startEditing = category => {
    setEditingId(category.id)
    setEditForm({ name: category.name || '', description: category.description || '' })
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditForm({ name: '', description: '' })
  }

  const handleUpdate = async e => {
    e.preventDefault()
    if (!editForm.name.trim()) return alert('Category name is required.')

    setSaving(true)
    const success = await updateCategory(editingId, {
      name: editForm.name.trim(),
      description: editForm.description.trim()
    })
    setSaving(false)
    if (success) cancelEditing()
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[350px_1fr]">
      <Panel title="Create Category">
        <form onSubmit={createCategory} className="space-y-4">
          <Field label="Category Name">
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="field" placeholder="Technical Support" />
          </Field>
          <Field label="Description">
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="field" rows="4" placeholder="Describe this category" />
          </Field>
          <PrimaryButton>Create Category</PrimaryButton>
        </form>
      </Panel>

      <Panel title="All Categories">
        <div className="space-y-3">
          {categories.map(item => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4 transition hover:border-violet-200">
              {editingId === item.id ? (
                <form onSubmit={handleUpdate} className="space-y-3">
                  <Field label="Category Name">
                    <input required value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} className="field" />
                  </Field>
                  <Field label="Description">
                    <textarea rows="3" value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} className="field" />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button type="button" onClick={cancelEditing} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-800">{item.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                    <p className="mt-2 text-xs text-slate-500">{item.active ? 'Active' : 'Inactive'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => startEditing(item)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-violet-50">Edit</button>
                    {item.active && (
                      <button onClick={() => deactivateCategory(item.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Deactivate</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          {categories.length === 0 && <Empty />}
        </div>
      </Panel>
    </div>
  )
}

function SlaSection({ policies, form, setForm, savePolicy, updatePolicy }) {
  return (
    <div className="space-y-6">
      <Panel title="Create SLA Policy">
        <form onSubmit={savePolicy} className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Field label="Priority">
            <select className="field" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
              <option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>CRITICAL</option>
            </select>
          </Field>
          <NumberField label="First Response (minutes)" value={form.firstResponseMinutes} onChange={v => setForm({ ...form, firstResponseMinutes: v })} />
          <NumberField label="Resolution (minutes)" value={form.resolutionMinutes} onChange={v => setForm({ ...form, resolutionMinutes: v })} />
          <NumberField label="Warning Before (minutes)" value={form.warningBeforeMinutes} onChange={v => setForm({ ...form, warningBeforeMinutes: v })} />
          <div className="flex items-end"><PrimaryButton>Create Policy</PrimaryButton></div>
        </form>
      </Panel>

      <Panel title="Configured SLA Policies">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-violet-50 text-slate-600">
              <tr>{['Priority', 'First Response', 'Resolution', 'Warning', 'Active', 'Action'].map(x => <th key={x} className="p-3 font-semibold">{x}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {policies.map(policy => (
                <tr key={policy.id} className="hover:bg-violet-50/40">
                  <td className="p-3 font-semibold">{policy.priority}</td>
                  <td className="p-3">{policy.firstResponseMinutes} min</td>
                  <td className="p-3">{policy.resolutionMinutes} min</td>
                  <td className="p-3">{policy.warningBeforeMinutes} min</td>
                  <td className="p-3"><StatusBadge value={policy.active ? 'Active' : 'Inactive'} /></td>
                  <td className="p-3">
                    <button onClick={() => updatePolicy(policy.id, policy)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-violet-50">
                      {policy.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
              {policies.length === 0 && <EmptyRow columns={6} />}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function FaqSection({ faqs, form, setForm, createFaq, updateFaq, updateFaqStatus }) {
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ question: '', answer: '', category: '' })
  const [saving, setSaving] = useState(false)

  const startEditing = faq => {
    setEditingId(faq.id)
    setEditForm({
      question: faq.question || '',
      answer: faq.answer || '',
      category: faq.category || ''
    })
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditForm({ question: '', answer: '', category: '' })
  }

  const handleUpdate = async e => {
    e.preventDefault()
    if (!editForm.question.trim() || !editForm.answer.trim()) {
      alert('Question and answer are required.')
      return
    }

    setSaving(true)
    const success = await updateFaq(editingId, {
      question: editForm.question.trim(),
      answer: editForm.answer.trim(),
      category: editForm.category.trim()
    })
    setSaving(false)
    if (success) cancelEditing()
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <Panel title="Create FAQ">
        <form onSubmit={createFaq} className="space-y-4">
          <Field label="Question">
            <textarea required rows="3" className="field" value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} />
          </Field>
          <Field label="Answer">
            <textarea required rows="5" className="field" value={form.answer} onChange={e => setForm({ ...form, answer: e.target.value })} />
          </Field>
          <Field label="Category">
            <input className="field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
          </Field>
          <PrimaryButton>Create FAQ</PrimaryButton>
        </form>
      </Panel>

      <Panel title="FAQ Knowledge Base">
        <div className="space-y-3">
          {faqs.map(faq => (
            <div key={faq.id} className="rounded-xl border border-slate-200 p-4">
              {editingId === faq.id ? (
                <form onSubmit={handleUpdate} className="space-y-3">
                  <Field label="Question">
                    <textarea required rows="3" className="field" value={editForm.question} onChange={e => setEditForm({ ...editForm, question: e.target.value })} />
                  </Field>
                  <Field label="Answer">
                    <textarea required rows="5" className="field" value={editForm.answer} onChange={e => setEditForm({ ...editForm, answer: e.target.value })} />
                  </Field>
                  <Field label="Category">
                    <input className="field" value={editForm.category} onChange={e => setEditForm({ ...editForm, category: e.target.value })} />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={saving} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">{saving ? 'Saving...' : 'Save Changes'}</button>
                    <button type="button" onClick={cancelEditing} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50">Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap justify-between gap-3">
                    <p className="font-semibold text-slate-800">{faq.question}</p>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => startEditing(faq)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:bg-violet-50">Edit</button>
                      <button onClick={() => updateFaqStatus(faq)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:bg-violet-50">{faq.isActive ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{faq.answer}</p>
                  <p className="mt-3 text-xs text-slate-400">{faq.category || 'Uncategorized'} · {faq.isActive ? 'Active' : 'Inactive'}</p>
                </>
              )}
            </div>
          ))}
          {faqs.length === 0 && <Empty />}
        </div>
      </Panel>
    </div>
  )
}

function FeedbackSection({ feedback, deleteFeedback }) {
  return (
    <Panel title="Customer Feedback">
      <div className="space-y-3">
        {feedback.map(item => (
          <div key={item.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-violet-200">
            <div>
              <p className="font-semibold text-slate-800">Rating: {item.rating} / 5</p>
              <p className="mt-2 text-sm text-slate-600">{item.comment || 'No comment provided.'}</p>
              <p className="mt-3 text-xs text-slate-400">Ticket ID: {item.ticketId ?? '-'} · Customer ID: {item.customerId ?? '-'}</p>
            </div>
            <button onClick={() => deleteFeedback(item.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button>
          </div>
        ))}
        {feedback.length === 0 && <Empty />}
      </div>
    </Panel>
  )
}

function AuditSection({ logs }) {
  return (
    <Panel title="System Audit Logs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="bg-violet-50 text-slate-600">
            <tr>{['ID', 'Actor', 'Action', 'Entity', 'Entity ID', 'Date'].map(x => <th key={x} className="p-3 font-semibold">{x}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map(log => (
              <tr key={log.id} className="hover:bg-violet-50/40">
                <td className="p-3">{log.id}</td>
                <td className="p-3">{log.actorId ?? '-'}</td>
                <td className="p-3 font-medium">{log.action}</td>
                <td className="p-3">{log.entityType}</td>
                <td className="p-3">{log.entityId ?? '-'}</td>
                <td className="p-3 text-slate-500">{date(log.createdAt)}</td>
              </tr>
            ))}
            {logs.length === 0 && <EmptyRow columns={6} />}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function AgentPerformanceSection({ tickets, users }) {
  const agents = users.filter(person => person.roles?.includes('ROLE_AGENT'))

  const getAgentStats = agent => {
    const assignedTickets = tickets.filter(ticket =>
      String(ticket.assignedAgentId) === String(agent.id)
    )

    const open = assignedTickets.filter(ticket => ticket.status === 'OPEN').length
    const inProgress = assignedTickets.filter(ticket => ticket.status === 'IN_PROGRESS').length
    const resolved = assignedTickets.filter(ticket => ticket.status === 'RESOLVED').length
    const closed = assignedTickets.filter(ticket => ticket.status === 'CLOSED').length

    const resolutionTimes = assignedTickets
      .filter(ticket =>
        ['RESOLVED', 'CLOSED'].includes(ticket.status) &&
        ticket.createdAt &&
        (ticket.resolvedAt || ticket.closedAt || ticket.updatedAt)
      )
      .map(ticket => {
        const start = new Date(ticket.createdAt).getTime()
        const end = new Date(ticket.resolvedAt || ticket.closedAt || ticket.updatedAt).getTime()
        if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null
        return (end - start) / (1000 * 60 * 60)
      })
      .filter(value => value !== null)

    const averageResolutionHours = resolutionTimes.length
      ? resolutionTimes.reduce((sum, value) => sum + value, 0) / resolutionTimes.length
      : null

    return { assigned: assignedTickets.length, open, inProgress, resolved, closed, averageResolutionHours }
  }

  const agentData = agents.map(agent => ({ ...agent, stats: getAgentStats(agent) }))
  const totalAssigned = agentData.reduce((sum, agent) => sum + agent.stats.assigned, 0)
  const totalOpen = agentData.reduce((sum, agent) => sum + agent.stats.open, 0)
  const totalInProgress = agentData.reduce((sum, agent) => sum + agent.stats.inProgress, 0)
  const totalResolved = agentData.reduce((sum, agent) => sum + agent.stats.resolved, 0)
  const totalClosed = agentData.reduce((sum, agent) => sum + agent.stats.closed, 0)
  const maxAssigned = Math.max(...agentData.map(agent => agent.stats.assigned), 1)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat title="Total Agents" value={agents.length} />
        <Stat title="Assigned Tickets" value={totalAssigned} />
        <Stat title="Open Tickets" value={totalOpen} />
        <Stat title="In Progress" value={totalInProgress} />
        <Stat title="Resolved / Closed" value={totalResolved + totalClosed} />
      </div>

      <Panel title="Agent Workload">
        <p className="mb-5 text-sm text-slate-500">Compare how many tickets are assigned to each active or inactive agent.</p>
        {agentData.length === 0 ? <Empty /> : (
          <div className="space-y-5">
            {agentData.map(agent => (
              <div key={agent.id}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">{agent.name || `Agent ${agent.id}`}</p>
                    <p className="text-xs text-slate-500">{agent.email}</p>
                  </div>
                  <span className="text-sm font-semibold text-violet-700">{agent.stats.assigned} tickets</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 transition-all" style={{ width: `${agent.stats.assigned / maxAssigned * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Agent Performance Details">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-violet-50 text-slate-600">
              <tr>{['Agent', 'Account', 'Assigned', 'Open', 'In Progress', 'Resolved', 'Closed', 'Avg. Resolution'].map(label => <th key={label} className="p-3 font-semibold">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agentData.map(agent => (
                <tr key={agent.id} className="hover:bg-violet-50/40">
                  <td className="p-3"><p className="font-semibold">{agent.name}</p><p className="text-xs text-slate-500">{agent.email}</p></td>
                  <td className="p-3"><StatusBadge value={agent.active ? 'Active' : 'Inactive'} /></td>
                  <td className="p-3 font-semibold">{agent.stats.assigned}</td>
                  <td className="p-3">{agent.stats.open}</td>
                  <td className="p-3">{agent.stats.inProgress}</td>
                  <td className="p-3">{agent.stats.resolved}</td>
                  <td className="p-3">{agent.stats.closed}</td>
                  <td className="p-3">{agent.stats.averageResolutionHours === null ? 'Not available' : `${agent.stats.averageResolutionHours.toFixed(1)} hrs`}</td>
                </tr>
              ))}
              {agentData.length === 0 && <EmptyRow columns={8} />}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Average resolution time is calculated from ticket creation to the available resolved, closed, or updated timestamp. It is shown only when the ticket contains usable timestamps.
        </p>
      </Panel>
    </div>
  )
}

function ReportsSection({ tickets, users, feedback, auditLogs }) {
  const reports = [
    {
      title: 'Tickets Report',
      description: 'Export ticket numbers, subjects, customers, agents, priorities and statuses.',
      data: tickets,
      columns: [
        { label: 'Ticket ID', key: 'id' },
        { label: 'Ticket Number', key: 'ticketNumber' },
        { label: 'Subject', key: 'subject' },
        { label: 'Customer ID', key: 'customerId' },
        { label: 'Assigned Agent ID', key: 'assignedAgentId' },
        { label: 'Priority', key: 'priority' },
        { label: 'Status', key: 'status' },
        { label: 'Created At', key: 'createdAt' }
      ],
      filename: 'tickets-report'
    },
    {
      title: 'Users Report',
      description: 'Export user names, email addresses, roles and account status.',
      data: users,
      columns: [
        { label: 'User ID', key: 'id' },
        { label: 'Name', key: 'name' },
        { label: 'Email', key: 'email' },
        { label: 'Roles', key: 'roles' },
        { label: 'Active', key: 'active' },
        { label: 'Created At', key: 'createdAt' }
      ],
      filename: 'users-report'
    },
    {
      title: 'Customer Feedback Report',
      description: 'Export customer ratings, comments and related ticket information.',
      data: feedback,
      columns: [
        { label: 'Feedback ID', key: 'id' },
        { label: 'Ticket ID', key: 'ticketId' },
        { label: 'Customer ID', key: 'customerId' },
        { label: 'Rating', key: 'rating' },
        { label: 'Comment', key: 'comment' }
      ],
      filename: 'feedback-report'
    },
    {
      title: 'Audit Logs Report',
      description: 'Export system activity, actors, actions and timestamps.',
      data: auditLogs,
      columns: [
        { label: 'Log ID', key: 'id' },
        { label: 'Actor ID', key: 'actorId' },
        { label: 'Action', key: 'action' },
        { label: 'Entity Type', key: 'entityType' },
        { label: 'Entity ID', key: 'entityId' },
        { label: 'Created At', key: 'createdAt' }
      ],
      filename: 'audit-logs-report'
    }
  ]

  return (
    <div className="space-y-6">
      <Panel title="Export System Reports">
        <p className="mb-5 text-sm text-slate-500">
          Download your SupportAI management data as CSV files. These files can be opened in Microsoft Excel or Google Sheets.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {reports.map(report => (
            <div key={report.filename} className="rounded-xl border border-slate-200 p-5 transition hover:border-violet-200 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-slate-800">{report.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{report.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{report.data.length} records</span>
              </div>
              <button
                onClick={() => downloadCsv(report.data, report.columns, report.filename)}
                disabled={report.data.length === 0}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
              >
                Download CSV
              </button>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function downloadCsv(data, columns, filename) {
  if (!data || data.length === 0) return alert('No data available to export.')

  const escapeCsvValue = value => {
    if (value === null || value === undefined) return '""'
    let text = Array.isArray(value) ? value.join(', ') : typeof value === 'object' ? JSON.stringify(value) : String(value)
    if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }

  const header = columns.map(column => escapeCsvValue(column.label)).join(',')
  const rows = data.map(item => columns.map(column => escapeCsvValue(item[column.key])).join(','))
  const csvContent = '\uFEFF' + [header, ...rows].join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Distribution({ rows }) {
  if (!rows.length) return <Empty />
  const max = Math.max(...rows.map(row => Number(row.total || 0)), 1)

  return (
    <div className="space-y-5">
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`}>
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-slate-600">{row.label || 'Unknown'}</span>
            <strong className="text-slate-800">{row.total}</strong>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500" style={{ width: `${Number(row.total || 0) / max * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Stat({ title, value, icon = '▦' }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-violet-500 to-indigo-500" />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-xl text-violet-600 transition group-hover:bg-violet-100">{icon}</div>
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-xl font-extrabold text-slate-900">{value}</p>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="mb-5 border-b border-slate-100 pb-4 text-lg font-bold text-slate-900">{title}</h3>
      {children}
    </section>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  )
}

function NumberField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <input type="number" min="1" required value={value} onChange={e => onChange(e.target.value)} className="field" />
    </Field>
  )
}

function Search({ value, onChange }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)} placeholder="Search..." className="field max-w-md" />
  )
}

function PrimaryButton({ children }) {
  return (
    <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {children}
    </button>
  )
}

function StatusBadge({ value }) {
  const normalized = String(value || '').toUpperCase()
  let style = 'bg-slate-100 text-slate-600'

  if (['ACTIVE', 'RESOLVED', 'CLOSED', 'LOW'].includes(normalized)) style = 'bg-emerald-50 text-emerald-700'
  else if (['INACTIVE', 'CRITICAL', 'HIGH'].includes(normalized)) style = 'bg-red-50 text-red-700'
  else if (['OPEN', 'MEDIUM', 'IN_PROGRESS'].includes(normalized)) style = 'bg-amber-50 text-amber-700'

  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${style}`}>{value}</span>
}

function Empty() {
  return <p className="py-8 text-center text-sm text-slate-400">No records found.</p>
}

function EmptyRow({ columns }) {
  return <tr><td colSpan={columns} className="p-8 text-center text-slate-400">No records found.</td></tr>
}

function Loading() {
  return <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">Loading dashboard data...</p>
}

function date(value) {
  return value ? new Date(value).toLocaleString() : '-'
}

export default AdminDashboard
