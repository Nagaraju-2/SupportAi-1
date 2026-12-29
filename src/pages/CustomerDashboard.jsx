
import NotificationCenter from '../components/NotificationCenter'
import { useEffect, useState, useRef } from 'react'
import api from '../services/api'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function CustomerDashboard() {
  const { user, logout } = useAuth()

  const [tickets, setTickets] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [creating, setCreating] = useState(false)

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [sortOrder, setSortOrder] = useState('NEWEST')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)
  const [copiedTicketId, setCopiedTicketId] = useState(null)

  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am SupportAI. How can I help you today?',
    },
  ])

  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  const chatEndRef = useRef(null)

  const [form, setForm] = useState({
    subject: '',
    description: '',
    categoryId: '',
  })

  // LOAD DASHBOARD

  const loadDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const [ticketResponse, categoryResponse] = await Promise.all([
        api.get('/tickets/my-tickets'),
        api.get('/categories'),
      ])

      setTickets(ticketResponse.data)
      setCategories(categoryResponse.data)
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [chatMessages, aiLoading])

  // CLOSE MODAL USING ESCAPE KEY

  useEffect(() => {
    if (!showForm) return

    const handleEscape = (e) => {
      if (e.key === 'Escape' && !creating) {
        setShowForm(false)
      }
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [showForm, creating])

  // CLOSE MOBILE SIDEBAR AND PROFILE MENU USING ESCAPE

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setMobileSidebarOpen(false)
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  // SIDEBAR TOGGLE

  const toggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setDesktopSidebarOpen((previous) => !previous)
    } else {
      setMobileSidebarOpen((previous) => !previous)
    }
  }

  // TICKET FORM

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleCreateTicket = async (e) => {
    e.preventDefault()

    try {
      setCreating(true)
      setError('')

      await api.post('/tickets', {
        subject: form.subject,
        description: form.description,
        categoryId: Number(form.categoryId),
      })

      setForm({
        subject: '',
        description: '',
        categoryId: '',
      })

      setShowForm(false)
      await loadDashboard()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to create ticket.'
      )
    } finally {
      setCreating(false)
    }
  }

  // AI ASSISTANT

  const sendAiMessage = async (e) => {
    e?.preventDefault()

    const question = aiInput.trim()

    if (!question || aiLoading) return

    setAiError('')
    setAiInput('')

    setChatMessages((previous) => [
      ...previous,
      {
        role: 'user',
        content: question,
      },
    ])

    try {
      setAiLoading(true)

      const response = await api.post('/ai/ask', {
        question,
      })

      const answer = response.data?.answer

      if (!answer) {
        throw new Error('AI returned an empty response.')
      }

      setChatMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: answer,
        },
      ])
    } catch (err) {
      console.error('AI request failed:', err)

      setAiError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        'Unable to connect to SupportAI. Please try again.'
      )
    } finally {
      setAiLoading(false)
    }
  }

  const clearAiConversation = () => {
    if (aiLoading) return

    setChatMessages([
      {
        role: 'assistant',
        content: 'Hello! I am SupportAI. How can I help you today?',
      },
    ])

    setAiInput('')
    setAiError('')
  }

  const suggestedQuestions = [
    'How can I reset my password?',
    'How can I check my ticket status?',
    'How do I contact customer support?',
    'How can I report a technical issue?',
  ]

  // DASHBOARD HELPERS

  const countStatus = (status) =>
    tickets.filter((ticket) => ticket.status === status).length

  const handleLogout = async () => {
    try {
      const savedUser = JSON.parse(
        sessionStorage.getItem('supportai_user')
      )

      if (savedUser?.refreshToken) {
        await api.post('/auth/logout', {
          refreshToken: savedUser.refreshToken,
        })
      }
    } catch (err) {
      console.error('Logout request failed:', err)
    } finally {
      logout()
      window.location.href = '/'
    }
  }

  const statusStyle = (status) => {
    const styles = {
      OPEN: 'bg-blue-50 text-blue-700 border-blue-100',
      IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-100',
      RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
    }

    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const priorityStyle = (priority) => {
    const styles = {
      LOW: 'bg-slate-100 text-slate-600',
      MEDIUM: 'bg-blue-50 text-blue-700',
      HIGH: 'bg-orange-50 text-orange-700',
      CRITICAL: 'bg-red-50 text-red-700',
    }

    return styles[priority] || 'bg-gray-100 text-gray-700'
  }

  const formatStatus = (status) =>
    status?.replace('_', ' ') || '-'

  // TICKET SEARCH, FILTERS AND SORTING

  const filteredTickets = tickets.filter((ticket) => {
    const search = searchTerm.trim().toLowerCase()

    const matchesSearch =
      !search ||
      ticket.ticketNumber?.toLowerCase().includes(search) ||
      ticket.subject?.toLowerCase().includes(search)

    const matchesStatus =
      statusFilter === 'ALL' ||
      ticket.status === statusFilter

    const matchesPriority =
      priorityFilter === 'ALL' ||
      ticket.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  const priorityWeight = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  }

  const sortedTickets = [...filteredTickets].sort((a, b) => {
    if (sortOrder === 'PRIORITY') {
      return (
        (priorityWeight[b.priority] || 0) -
        (priorityWeight[a.priority] || 0)
      )
    }

    const dateA = new Date(a.createdAt || 0).getTime()
    const dateB = new Date(b.createdAt || 0).getTime()

    return sortOrder === 'OLDEST'
      ? dateA - dateB
      : dateB - dateA
  })

  const totalPages = Math.max(
    1,
    Math.ceil(sortedTickets.length / pageSize)
  )

  const safeCurrentPage = Math.min(currentPage, totalPages)
  const startIndex = (safeCurrentPage - 1) * pageSize

  const paginatedTickets = sortedTickets.slice(
    startIndex,
    startIndex + pageSize
  )

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL'

  const resetPage = () => setCurrentPage(1)

  const clearFilters = () => {
    setSearchTerm('')
    setStatusFilter('ALL')
    setPriorityFilter('ALL')
    setCurrentPage(1)
  }

  const selectStatus = (status) => {
    setStatusFilter(status)
    setCurrentPage(1)
  }

  const handleCopyTicket = async (ticketNumber) => {
    try {
      await navigator.clipboard.writeText(ticketNumber)
      setCopiedTicketId(ticketNumber)

      setTimeout(() => {
        setCopiedTicketId(null)
      }, 1800)
    } catch (err) {
      console.error('Unable to copy ticket number:', err)
    }
  }

  const handleNavbarSearch = (e) => {
    e.preventDefault()
    setCurrentPage(1)

    document.getElementById('my-tickets')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  // SUMMARY CARDS

  const summaryCards = [
    {
      label: 'Total Tickets',
      value: tickets.length,
      icon: '📁',
      description: 'All your requests',
      iconBg: 'bg-violet-50',
    },
    {
      label: 'Open Tickets',
      value: countStatus('OPEN'),
      icon: '📨',
      description: 'Waiting for support',
      iconBg: 'bg-blue-50',
    },
    {
      label: 'In Progress',
      value: countStatus('IN_PROGRESS'),
      icon: '⏳',
      description: 'Currently being handled',
      iconBg: 'bg-amber-50',
    },
    {
      label: 'Resolved',
      value: countStatus('RESOLVED'),
      icon: '✓',
      description: 'Successfully resolved',
      iconBg: 'bg-emerald-50',
    },
  ]

  // SIDEBAR NAVIGATION

  const navItems = [
    {
      label: 'Overview',
      icon: '▦',
      target: 'dashboard-overview',
    },
    {
      label: 'My Tickets',
      icon: '▤',
      target: 'my-tickets',
    },
    {
      label: 'Create Ticket',
      icon: '+',
      target: 'create-ticket',
      action: true,
    },
    {
      label: 'AI Assistant',
      icon: '✧',
      target: 'ai-assistant',
    },
  ]

  const navigateTo = (item) => {
    setMobileSidebarOpen(false)

    if (item.action) {
      setShowForm(true)
      return
    }

    document.getElementById(item.target)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const avatarLetter = (user?.name || 'C').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-br from-slate-50 via-violet-50/40 to-indigo-50/50 text-slate-800">

      {/* FIXED NAVBAR */}

      <header className="fixed top-0 left-0 right-0 z-50 h-[76px] border-b border-slate-200/70 bg-white/95 shadow-sm backdrop-blur-xl">

        <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">

          {/* LEFT: HAMBURGER + BRAND */}

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              title={desktopSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xl text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
            >
              ☰
            </button>

            <div className="flex min-w-0 items-center gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-xl font-bold text-white shadow-lg shadow-violet-200">
                S
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  SupportAI
                </h1>

                <p className="hidden text-xs font-medium text-slate-500 sm:block">
                  Customer Workspace
                </p>
              </div>

            </div>
          </div>

          {/* NAVBAR SEARCH */}

          <div className="hidden max-w-md flex-1 md:block">

            <form
              onSubmit={handleNavbarSearch}
              className="relative mx-auto w-full max-w-sm"
            >
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  resetPage()
                }}
                placeholder="Search your tickets..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />

              <button type="submit" className="sr-only">
                Search tickets
              </button>
            </form>

          </div>

          {/* NAVBAR RIGHT */}

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">

            <NotificationCenter />

            {/* PROFILE MENU */}

            <div className="relative">

              <button
                type="button"
                onClick={() =>
                  setProfileMenuOpen((previous) => !previous)
                }
                className="flex items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 transition hover:border-violet-100 hover:bg-violet-50/70 sm:px-3"
                aria-expanded={profileMenuOpen}
                aria-label="Open profile menu"
              >

                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white shadow-md shadow-violet-200">
                  {avatarLetter}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-slate-800">
                    {user?.name || 'Customer'}
                  </p>

                  <p className="text-xs text-slate-500">
                    Customer
                  </p>
                </div>

                <span className="hidden text-xs text-slate-400 sm:block">
                  {profileMenuOpen ? '▲' : '▼'}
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
                        {user?.name || 'Customer'}
                      </p>

                      <p className="text-xs text-slate-500">
                        Customer account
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
                      onClick={() => {
                        setProfileMenuOpen(false)
                        handleLogout()
                      }}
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

        {/* MOBILE SEARCH */}

        <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">

          <form onSubmit={handleNavbarSearch} className="relative">

            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              ⌕
            </span>

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                resetPage()
              }}
              placeholder="Search your tickets..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
            />

          </form>

        </div>

      </header>

      {/* MOBILE SIDEBAR OVERLAY */}

      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-[55] bg-slate-950/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`
          fixed left-0 top-[76px] z-[60]
          flex h-[calc(100vh-76px)] flex-col
          border-r border-slate-200/70 bg-white
          shadow-[8px_0_35px_rgba(99,102,241,0.06)]
          transition-transform duration-300
          w-[260px]
          ${
            desktopSidebarOpen
              ? 'lg:translate-x-0'
              : 'lg:-translate-x-full'
          }
          ${
            mobileSidebarOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }
        `}
      >

        {/* SIDEBAR NAVIGATION */}

        <div className="flex-1 overflow-y-auto px-3 py-7">

          <p className="mb-5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1.5">

            {navItems.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigateTo(item)}
                title={item.label}
                className={`
                  group flex w-full items-center gap-3
                  rounded-xl px-3 py-3 text-sm font-semibold
                  transition-all duration-200
                  ${
                    index === 0
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200'
                      : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
                  }
                `}
              >

                <span className="w-6 shrink-0 text-center text-lg">
                  {item.icon}
                </span>

                <span>{item.label}</span>

                {item.label === 'My Tickets' && (
                  <span className="ml-auto rounded-full bg-violet-100 px-2 py-0.5 text-[10px] text-violet-700">
                    {tickets.length}
                  </span>
                )}

              </button>
            ))}

          </nav>

          <div className="my-7 border-t border-slate-200/70" />

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Account
          </p>

          <nav className="space-y-1.5">

            <Link
              to="/profile"
              onClick={() => setMobileSidebarOpen(false)}
              title="My Profile"
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
            >
              <span className="w-6 text-center text-lg">◉</span>
              My Profile
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600"
            >
              <span className="w-6 text-center text-lg">↗</span>
              Logout
            </button>

          </nav>

        </div>

        {/* SIDEBAR USER */}

        <div className="border-t border-slate-200/70 p-4">

          <div className="flex items-center gap-3">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
              {avatarLetter}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.name || 'Customer'}
              </p>

              <p className="text-[11px] text-slate-400">
                Customer account
              </p>
            </div>

          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <div
        className={`
          min-h-screen min-w-0 pt-[76px]
          transition-[margin] duration-300
          ${desktopSidebarOpen ? 'lg:ml-[260px]' : 'lg:ml-0'}
        `}
      >

        {/* DASHBOARD BODY */}

        <main className="mx-auto max-w-[1600px] px-4 py-7 sm:px-6 lg:px-8">

          {/* WELCOME */}

          <section
            id="dashboard-overview"
            className="mb-7 flex scroll-mt-28 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >

            <div>
              <p className="mb-1 text-sm font-semibold text-violet-600">
                YOUR SUPPORT WORKSPACE
              </p>

              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Welcome back, {user?.name || 'Customer'}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Track requests, manage tickets and get instant assistance.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-xl"
            >
              <span className="text-lg">+</span>
              Create Ticket
            </button>

          </section>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* SUMMARY + AI ASSISTANT */}

          <div className="mb-8 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,13fr)_minmax(320px,7fr)]">

            {/* TICKET OVERVIEW */}

            <section className="flex min-w-0 flex-col">

              <div className="mb-4 flex items-center justify-between gap-3">

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Ticket Overview
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Your support activity at a glance.
                  </p>
                </div>

                <span className="hidden rounded-full border border-violet-100 bg-violet-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-violet-700 sm:inline-flex">
                  Live Summary
                </span>

              </div>

              <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">

                {summaryCards.map((item) => (
                  <div
                    key={item.label}
                    className="relative flex min-h-[112px] items-center justify-between overflow-hidden rounded-2xl border border-white bg-white/90 p-4 shadow-sm backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                  >

                    <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-violet-500 to-indigo-500 opacity-70" />

                    <div className="min-w-0 pl-1">
                      <p className="text-xs font-semibold text-slate-500">
                        {item.label}
                      </p>

                      <p className="mt-1 text-3xl font-extrabold text-slate-900">
                        {loading ? '...' : item.value}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.iconBg} text-xl`}>
                      {item.icon}
                    </div>

                  </div>
                ))}

              </div>

            </section>

            {/* MAIN SUPPORTAI ASSISTANT */}

            <section
              id="ai-assistant"
              className="flex min-w-0 scroll-mt-28 flex-col overflow-hidden rounded-2xl border border-white bg-white/90 shadow-lg shadow-violet-100/60 backdrop-blur-xl"
            >

              <div className="relative overflow-hidden bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 px-4 py-4">

                <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />

                <div className="relative flex items-center justify-between gap-2">

                  <div className="flex min-w-0 items-center gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-2xl">
                      🤖
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white">
                        SupportAI Assistant
                      </h3>

                      <p className="flex items-center gap-1.5 text-[11px] text-violet-100">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                        Ready to help you
                      </p>
                    </div>

                  </div>

                  <button
                    type="button"
                    onClick={clearAiConversation}
                    disabled={aiLoading}
                    className="shrink-0 rounded-lg border border-white/20 bg-white/15 px-3 py-2 text-[11px] font-semibold text-white/90 transition hover:bg-white/25 disabled:opacity-50"
                  >
                    Clear chat
                  </button>

                </div>

              </div>

              {/* QUICK QUESTIONS */}

              <div className="border-b border-slate-100 px-4 pb-3 pt-4">

                <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Quick questions
                </p>

                <div className="grid grid-cols-2 gap-2">

                  {suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => setAiInput(question)}
                      className="rounded-lg border border-violet-100 bg-violet-50/70 px-2.5 py-2 text-left text-[10px] font-medium leading-4 text-violet-700 transition hover:border-violet-200 hover:bg-violet-100 disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}

                </div>

              </div>

              {/* CHAT MESSAGES */}

              <div className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-slate-50/80 to-white p-4 min-h-[150px] max-h-[260px]">

                {chatMessages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${
                      message.role === 'user'
                        ? 'justify-end'
                        : 'justify-start'
                    }`}
                  >

                    <div
                      className={`max-w-[92%] rounded-2xl px-3 py-2.5 ${
                        message.role === 'user'
                          ? 'rounded-br-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                          : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700 shadow-sm'
                      }`}
                    >

                      <p className="mb-1 text-[10px] font-bold opacity-70">
                        {message.role === 'user' ? 'You' : 'SupportAI'}
                      </p>

                      <p className="whitespace-pre-wrap break-words text-xs leading-5">
                        {message.content}
                      </p>

                    </div>

                  </div>
                ))}

                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                      <p className="animate-pulse text-xs text-slate-500">
                        SupportAI is thinking...
                      </p>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />

              </div>

              {aiError && (
                <div className="mx-3 mt-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                  {aiError}
                </div>
              )}

              {/* CHAT INPUT */}

              <form
                onSubmit={sendAiMessage}
                className="border-t border-slate-100 bg-white p-3"
              >

                <div className="flex gap-2">

                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask anything..."
                    disabled={aiLoading}
                    maxLength={2000}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:opacity-60"
                  />

                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="shrink-0 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {aiLoading ? '...' : 'Send'}
                  </button>

                </div>

                <p className="mt-2 text-center text-[9px] text-slate-400">
                  Never share passwords or sensitive information.
                </p>

              </form>

            </section>

          </div>

          {/* CREATE TICKET MODAL */}

          {showForm && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm"
              onClick={(e) => {
                if (e.target === e.currentTarget && !creating) {
                  setShowForm(false)
                }
              }}
            >

              <section
                id="create-ticket"
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-ticket-title"
                className="relative max-h-[90vh] w-full max-w-2xl animate-in overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl fade-in zoom-in-95 duration-200"
              >

                <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-violet-100 bg-gradient-to-r from-violet-50 to-indigo-50 px-5 py-4">

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-xl text-white shadow-sm">
                      +
                    </div>

                    <div>
                      <h3
                        id="create-ticket-title"
                        className="text-lg font-bold text-slate-900"
                      >
                        Create Support Ticket
                      </h3>

                      <p className="text-xs text-slate-500">
                        Submit your issue to our support team.
                      </p>
                    </div>

                  </div>

                  <button
                    type="button"
                    onClick={() => !creating && setShowForm(false)}
                    disabled={creating}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-slate-700 disabled:opacity-40"
                    aria-label="Close form"
                  >
                    ✕
                  </button>

                </div>

                <form onSubmit={handleCreateTicket}>

                  <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">

                    <div>

                      <label
                        htmlFor="ticket-subject"
                        className="mb-1.5 block text-xs font-bold text-slate-700"
                      >
                        Ticket Subject <span className="text-red-500">*</span>
                      </label>

                      <input
                        id="ticket-subject"
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        required
                        maxLength={150}
                        placeholder="e.g. Unable to access my account"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                      />

                      <p className="mt-1 text-[10px] text-slate-400">
                        Maximum 150 characters.
                      </p>

                    </div>

                    <div>

                      <label
                        htmlFor="ticket-category"
                        className="mb-1.5 block text-xs font-bold text-slate-700"
                      >
                        Issue Category <span className="text-red-500">*</span>
                      </label>

                      <select
                        id="ticket-category"
                        name="categoryId"
                        value={form.categoryId}
                        onChange={handleChange}
                        required
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                      >
                        <option value="">Choose a category</option>

                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}

                      </select>

                    </div>

                    <div className="md:col-span-2">

                      <div className="mb-1.5 flex items-center justify-between gap-2">

                        <label
                          htmlFor="ticket-description"
                          className="block text-xs font-bold text-slate-700"
                        >
                          Describe Your Issue <span className="text-red-500">*</span>
                        </label>

                        <span className="text-[10px] text-slate-400">
                          Please provide relevant details
                        </span>

                      </div>

                      <textarea
                        id="ticket-description"
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        required
                        rows={3}
                        placeholder="Explain what happened and what you have already tried..."
                        className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-5 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                      />

                      <p className="mt-1 text-[10px] text-slate-400">
                        Avoid sharing passwords or sensitive information.
                      </p>

                    </div>

                    <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 md:col-span-2">
                      <span className="text-blue-600">ⓘ</span>

                      <p className="text-xs text-blue-800">
                        New tickets are automatically assigned{' '}
                        <strong>Medium priority</strong>.
                      </p>
                    </div>

                  </div>

                  <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">

                    <p className="text-[10px] text-slate-400">
                      Review your details before submitting.
                    </p>

                    <div className="flex gap-2">

                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        disabled={creating}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={creating}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {creating ? (
                          <>
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Creating...
                          </>
                        ) : (
                          <>Submit Ticket →</>
                        )}
                      </button>

                    </div>

                  </div>

                </form>

              </section>

            </div>
          )}

          {/* MY SUPPORT TICKETS */}

          <section
            id="my-tickets"
            className="scroll-mt-28 overflow-hidden rounded-2xl border border-white bg-white/95 shadow-lg shadow-slate-200/40 backdrop-blur-xl"
          >

            <div className="border-b border-slate-100 p-5 sm:p-6">

              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

                <div>

                  <div className="flex items-center gap-2">

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                      ▤
                    </div>

                    <h3 className="text-xl font-extrabold text-slate-900">
                      My Support Tickets
                    </h3>

                  </div>

                  <p className="mt-2 text-sm text-slate-500">
                    Manage, search and track all your support requests.
                  </p>

                </div>

                <div className="flex items-center gap-2">

                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5">

                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Total tickets
                    </p>

                    <p className="text-lg font-extrabold text-slate-800">
                      {tickets.length}
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={loadDashboard}
                    disabled={loading}
                    className="h-[54px] w-[54px] rounded-xl border border-slate-200 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                    title="Refresh tickets"
                  >
                    ↻
                  </button>

                </div>

              </div>

              {/* STATUS TABS */}

              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-6">

                {[
                  { label: 'All Tickets', value: 'ALL', count: tickets.length },
                  { label: 'Open', value: 'OPEN', count: countStatus('OPEN') },
                  { label: 'In Progress', value: 'IN_PROGRESS', count: countStatus('IN_PROGRESS') },
                  { label: 'Resolved', value: 'RESOLVED', count: countStatus('RESOLVED') },
                  { label: 'Closed', value: 'CLOSED', count: countStatus('CLOSED') },
                ].map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => selectStatus(tab.value)}
                    className={`
                      inline-flex shrink-0 items-center gap-2 rounded-xl
                      px-3.5 py-2.5 text-xs font-bold transition
                      ${
                        statusFilter === tab.value
                          ? 'bg-violet-600 text-white shadow-md shadow-violet-200'
                          : 'bg-slate-50 text-slate-500 hover:bg-violet-50 hover:text-violet-700'
                      }
                    `}
                  >

                    {tab.label}

                    <span
                      className={`
                        rounded-md px-1.5 py-0.5 text-[10px]
                        ${
                          statusFilter === tab.value
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-slate-500'
                        }
                      `}
                    >
                      {tab.count}
                    </span>

                  </button>
                ))}

              </div>

              {/* SEARCH AND FILTERS */}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_170px_170px_170px_auto]">

                <div className="relative">

                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </span>

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value)
                      resetPage()
                    }}
                    placeholder="Search ticket number or subject..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-xs transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />

                </div>

                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value)
                    resetPage()
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="LOW">Low Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="HIGH">High Priority</option>
                  <option value="CRITICAL">Critical Priority</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value)
                    resetPage()
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="NEWEST">Newest First</option>
                  <option value="OLDEST">Oldest First</option>
                  <option value="PRIORITY">Highest Priority</option>
                </select>

                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value))
                    resetPage()
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value={5}>5 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                </select>

                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={!hasActiveFilters}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Reset
                </button>

              </div>

              {/* ACTIVE FILTERS */}

              {hasActiveFilters && (
                <div className="mt-4 flex flex-wrap items-center gap-2">

                  <span className="text-[11px] font-semibold text-slate-400">
                    Active filters:
                  </span>

                  {searchTerm.trim() && (
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-[10px] font-semibold text-violet-700">
                      Search: {searchTerm}
                    </span>
                  )}

                  {statusFilter !== 'ALL' && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">
                      Status: {formatStatus(statusFilter)}
                    </span>
                  )}

                  {priorityFilter !== 'ALL' && (
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-semibold text-orange-700">
                      Priority: {priorityFilter}
                    </span>
                  )}

                </div>
              )}

            </div>

            {/* TICKET TABLE */}

            {loading ? (

              <div className="p-14 text-center">

                <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-violet-100 border-t-violet-600" />

                <p className="text-sm text-slate-500">
                  Loading your tickets...
                </p>

              </div>

            ) : tickets.length === 0 ? (

              <div className="p-14 text-center">

                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-3xl">
                  📂
                </div>

                <h4 className="font-bold text-slate-800">
                  No tickets yet
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Create your first support ticket to get started.
                </p>

                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                  + Create Ticket
                </button>

              </div>

            ) : sortedTickets.length === 0 ? (

              <div className="p-14 text-center">

                <div className="mb-3 text-3xl">🔎</div>

                <h4 className="font-bold text-slate-800">
                  No matching tickets
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Try changing your search or filters.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-violet-700 hover:text-violet-900"
                >
                  Clear all filters
                </button>

              </div>

            ) : (

              <>

                <div className="overflow-x-auto">

                  <table className="w-full text-left">

                    <thead className="bg-slate-50/90 text-[10px] uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-bold">Ticket</th>
                        <th className="px-5 py-4 font-bold">Subject</th>
                        <th className="px-5 py-4 font-bold">Priority</th>
                        <th className="px-5 py-4 font-bold">Status</th>
                        <th className="px-5 py-4 font-bold">Created</th>
                        <th className="px-5 py-4 text-right font-bold">Action</th>
                      </tr>
                    </thead>

                    <tbody>

                      {paginatedTickets.map((ticket) => (
                        <tr
                          key={ticket.id}
                          className="group border-t border-slate-100 transition hover:bg-violet-50/40"
                        >

                          <td className="whitespace-nowrap px-5 py-4">

                            <div className="flex items-center gap-2">

                              <Link
                                to={`/customer/tickets/${ticket.id}`}
                                className="text-xs font-bold text-violet-700 hover:text-violet-900"
                              >
                                {ticket.ticketNumber}
                              </Link>

                              <button
                                type="button"
                                onClick={() => handleCopyTicket(ticket.ticketNumber)}
                                title="Copy ticket number"
                                className="text-xs text-slate-300 transition hover:text-violet-700"
                              >
                                {copiedTicketId === ticket.ticketNumber ? '✓' : '▢'}
                              </button>

                            </div>

                          </td>

                          <td className="min-w-[180px] px-5 py-4">
                            <p className="text-xs font-semibold text-slate-800">
                              {ticket.subject}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-5 py-4">
                            <span className={`inline-flex rounded-lg px-2.5 py-1 text-[10px] font-bold ${priorityStyle(ticket.priority)}`}>
                              {ticket.priority || '-'}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-5 py-4">
                            <span className={`inline-flex rounded-lg border px-2.5 py-1 text-[10px] font-bold ${statusStyle(ticket.status)}`}>
                              <span className="mr-1.5 flex h-1.5 w-1.5 self-center rounded-full bg-current" />
                              {formatStatus(ticket.status)}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                            {ticket.createdAt
                              ? new Date(ticket.createdAt).toLocaleDateString()
                              : '-'}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <Link
                              to={`/customer/tickets/${ticket.id}`}
                              className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900"
                            >
                              View Details
                              <span>→</span>
                            </Link>
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

                {/* PAGINATION */}

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">

                  <p className="text-xs text-slate-500">
                    Showing{' '}
                    <span className="font-bold text-slate-800">
                      {startIndex + 1}
                    </span>
                    {' '}to{' '}
                    <span className="font-bold text-slate-800">
                      {Math.min(startIndex + pageSize, sortedTickets.length)}
                    </span>
                    {' '}of{' '}
                    <span className="font-bold text-slate-800">
                      {sortedTickets.length}
                    </span>
                    {' '}tickets
                  </p>

                  <div className="flex items-center gap-2">

                    <button
                      type="button"
                      disabled={safeCurrentPage === 1}
                      onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ← Previous
                    </button>

                    <span className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700">
                      {safeCurrentPage} / {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={safeCurrentPage >= totalPages}
                      onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next →
                    </button>

                  </div>

                </div>

              </>

            )}

          </section>

          {/* FOOTER */}

          <footer className="py-7 text-center">
            <p className="text-[11px] text-slate-400">
              SupportAI Customer Portal · Your support, simplified.
            </p>
          </footer>

        </main>

      </div>

    </div>
  )
}

export default CustomerDashboard
