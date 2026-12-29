
import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../services/api'

export default function AdminAssignments({ embedded = false }) {
  const [tickets, setTickets] = useState([])
  const [agents, setAgents] = useState([])
  const [assignmentChoices, setAssignmentChoices] = useState({})
  const [selectedTickets, setSelectedTickets] = useState([])
  const [bulkAgentId, setBulkAgentId] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [assignmentFilter, setAssignmentFilter] = useState('ALL')

  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [bulkSaving, setBulkSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [ticketResponse, agentResponse] = await Promise.all([
        api.get('/tickets'),
        api.get('/admin/agents')
      ])

      const ticketList = Array.isArray(ticketResponse.data)
        ? ticketResponse.data
        : ticketResponse.data?.content || []

      const agentList = Array.isArray(agentResponse.data)
        ? agentResponse.data
        : []

      setTickets(ticketList)
      setAgents(agentList)

      setAssignmentChoices(
        Object.fromEntries(
          ticketList.map(ticket => [
            ticket.id,
            ticket.assignedAgentId == null
              ? ''
              : String(ticket.assignedAgentId)
          ])
        )
      )

      setSelectedTickets([])
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        'Could not load tickets or agents.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredTickets = useMemo(() => {
    const term = search.toLowerCase().trim()

    return tickets.filter(ticket => {
      const matchesSearch =
        String(ticket.ticketNumber || '').toLowerCase().includes(term) ||
        String(ticket.subject || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'ALL' || ticket.status === statusFilter

      const isUnassigned = ticket.assignedAgentId == null

      const matchesAssignment =
        assignmentFilter === 'ALL' ||
        (assignmentFilter === 'UNASSIGNED' && isUnassigned) ||
        (assignmentFilter === 'ASSIGNED' && !isUnassigned)

      return matchesSearch && matchesStatus && matchesAssignment
    })
  }, [tickets, search, statusFilter, assignmentFilter])

  const workload = useMemo(() => {
    return agents.map(agent => {
      const assignedCount = tickets.filter(
        ticket =>
          Number(ticket.assignedAgentId) === Number(agent.id)
      ).length

      return {
        ...agent,
        assignedCount
      }
    }).sort((a, b) => b.assignedCount - a.assignedCount)
  }, [agents, tickets])

  const unassignedCount = tickets.filter(
    ticket => ticket.assignedAgentId == null
  ).length

  const assignedCount = tickets.length - unassignedCount

  const allFilteredSelected =
    filteredTickets.length > 0 &&
    filteredTickets.every(ticket =>
      selectedTickets.includes(ticket.id)
    )

  function toggleTicket(ticketId) {
    setSelectedTickets(old =>
      old.includes(ticketId)
        ? old.filter(id => id !== ticketId)
        : [...old, ticketId]
    )
  }

  function toggleAllFiltered() {
    if (allFilteredSelected) {
      setSelectedTickets(old =>
        old.filter(
          id => !filteredTickets.some(ticket => ticket.id === id)
        )
      )
    } else {
      setSelectedTickets(old => [
        ...new Set([
          ...old,
          ...filteredTickets.map(ticket => ticket.id)
        ])
      ])
    }
  }

  async function saveAssignment(ticketId) {
    setSavingId(ticketId)
    setError('')
    setNotice('')

    try {
      const value = assignmentChoices[ticketId]
      const agentId = value === '' ? null : Number(value)

      await api.patch(`/tickets/${ticketId}/assignment`, {
        agentId
      })

      setNotice(`Assignment updated for ticket #${ticketId}.`)
      await loadData()
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        'Could not update ticket assignment.'
      )
    } finally {
      setSavingId(null)
    }
  }

  async function saveBulkAssignment() {
    if (selectedTickets.length === 0) {
      setError('Select at least one ticket.')
      return
    }

    if (bulkAgentId === '') {
      setError('Select an agent or choose Unassign.')
      return
    }

    const agentId =
      bulkAgentId === 'UNASSIGN' ? null : Number(bulkAgentId)

    const ticketIds = [...selectedTickets]

    setBulkSaving(true)
    setError('')
    setNotice('')

    try {
      const results = await Promise.allSettled(
        ticketIds.map(ticketId =>
          api.patch(`/tickets/${ticketId}/assignment`, {
            agentId
          })
        )
      )

      const succeeded = results.filter(
        result => result.status === 'fulfilled'
      ).length

      const failed = results.length - succeeded

      await loadData()

      if (failed === 0) {
        setNotice(
          `${succeeded} ticket(s) successfully ${
            agentId == null ? 'unassigned' : 'assigned'
          }.`
        )
      } else {
        setNotice(
          `${succeeded} ticket(s) updated successfully. ${failed} failed.`
        )
        setError(
          'Some assignments failed. Refresh and check those tickets.'
        )
      }
    } catch (err) {
      console.error(err)
      setError('Bulk assignment could not be completed.')
    } finally {
      setBulkSaving(false)
    }
  }

  return (
    <main className={
      embedded
        ? 'p-3 sm:p-5'
        : 'min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8'
    }>
      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            {!embedded && (
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-purple-600">
                Administration / Operations
              </p>
            )}

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Ticket Assignment
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Manage ticket ownership, distribute workload, and assign support requests to agents.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading || bulkSaving}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-purple-300 hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-base">↻</span>
            {loading ? 'Refreshing...' : 'Refresh data'}
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span className="font-bold">!</span>
            <p>{error}</p>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <span className="font-bold">✓</span>
            <p>{notice}</p>
          </div>
        )}

        {/* Summary cards */}
        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Active Agents"
            value={agents.length}
            description="Available support agents"
            icon="👥"
            iconBg="bg-blue-50"
            iconColor="text-blue-700"
          />

          <SummaryCard
            title="Total Tickets"
            value={tickets.length}
            description="Tickets in the system"
            icon="🎫"
            iconBg="bg-purple-50"
            iconColor="text-purple-700"
          />

          <SummaryCard
            title="Assigned Tickets"
            value={assignedCount}
            description="Tickets with an agent"
            icon="✓"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-700"
          />

          <SummaryCard
            title="Unassigned Tickets"
            value={unassignedCount}
            description="Waiting for assignment"
            icon="!"
            iconBg="bg-orange-50"
            iconColor="text-orange-700"
          />
        </section>

        {/* Workload */}
        <section className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Agent Workload
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Current ticket distribution across support agents.
              </p>
            </div>

            <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
              {agents.length} agents
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <LoadingMessage text="Loading agent workload..." />
            ) : workload.length === 0 ? (
              <EmptyState
                title="No active agents found"
                description="Activate an agent account before assigning tickets."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {workload.map(agent => {
                  const percentage = assignedCount > 0
                    ? Math.round(
                        agent.assignedCount / assignedCount * 100
                      )
                    : 0

                  return (
                    <div
                      key={agent.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-purple-200 hover:shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-purple-700">
                          {(agent.name || 'A')
                            .split(' ')
                            .map(part => part[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {agent.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {agent.email}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-xl font-bold text-slate-900">
                            {agent.assignedCount}
                          </p>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            Tickets
                          </p>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-500">
                            Workload share
                          </span>
                          <span className="font-bold text-purple-700">
                            {percentage}%
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-purple-600 transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Filters */}
        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Find and filter tickets
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search tickets and narrow down the assignment list.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search ticket number or subject..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
            >
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            <select
              value={assignmentFilter}
              onChange={e => setAssignmentFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
            >
              <option value="ALL">All assignments</option>
              <option value="ASSIGNED">Assigned only</option>
              <option value="UNASSIGNED">Unassigned only</option>
            </select>
          </div>
        </section>

        {/* Bulk assignment */}
        <section className="mb-5 overflow-hidden rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50 shadow-sm">
          <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-purple-700 shadow-sm">
                  ⇄
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Bulk Assignment
                </h2>
              </div>

              <p className="mt-3 text-sm text-slate-600">
                Select multiple tickets and assign them to one agent.
              </p>

              <p className="mt-1 text-sm font-semibold text-purple-700">
                {selectedTickets.length} ticket(s) selected
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
              <select
                value={bulkAgentId}
                onChange={e => setBulkAgentId(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-purple-200 bg-white px-3 py-3 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 sm:min-w-64"
              >
                <option value="">Choose an agent</option>
                <option value="UNASSIGN">Unassign selected tickets</option>

                {agents.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name} — {agent.email}
                  </option>
                ))}
              </select>

              <button
                onClick={saveBulkAssignment}
                disabled={
                  bulkSaving ||
                  selectedTickets.length === 0 ||
                  bulkAgentId === ''
                }
                className="rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {bulkSaving ? 'Updating...' : 'Apply Assignment'}
              </button>
            </div>
          </div>
        </section>

        {/* Ticket table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Ticket Directory
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage individual ticket assignments.
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {filteredTickets.length} results
            </span>
          </div>

          {loading ? (
            <div className="p-12">
              <LoadingMessage text="Loading assignment data..." />
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-10">
              <EmptyState
                title="No tickets found"
                description="Try changing your search or filter settings."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="w-12 px-5 py-4">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleAllFiltered}
                        aria-label="Select all filtered tickets"
                        className="h-4 w-4 rounded border-slate-300 accent-purple-700"
                      />
                    </th>
                    <th className="px-4 py-4">Ticket</th>
                    <th className="px-4 py-4">Subject</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Priority</th>
                    <th className="px-4 py-4">Assigned Agent</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredTickets.map(ticket => (
                    <tr
                      key={ticket.id}
                      className="transition hover:bg-purple-50/30"
                    >
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={selectedTickets.includes(ticket.id)}
                          onChange={() => toggleTicket(ticket.id)}
                          aria-label={`Select ticket ${ticket.ticketNumber || ticket.id}`}
                          className="h-4 w-4 rounded border-slate-300 accent-purple-700"
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="font-bold text-purple-700">
                          {ticket.ticketNumber || `#${ticket.id}`}
                        </span>
                      </td>

                      <td className="max-w-xs px-4 py-4">
                        <p className="truncate font-semibold text-slate-800">
                          {ticket.subject || 'Untitled ticket'}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge value={ticket.status} />
                      </td>

                      <td className="px-4 py-4">
                        <PriorityBadge value={ticket.priority} />
                      </td>

                      <td className="px-4 py-4">
                        <select
                          className="w-64 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                          value={assignmentChoices[ticket.id] ?? ''}
                          onChange={e =>
                            setAssignmentChoices(old => ({
                              ...old,
                              [ticket.id]: e.target.value
                            }))
                          }
                        >
                          <option value="">Unassigned</option>

                          {agents.map(agent => (
                            <option key={agent.id} value={agent.id}>
                              {agent.name} — {agent.email}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          disabled={
                            savingId === ticket.id ||
                            String(ticket.assignedAgentId ?? '') ===
                              String(assignmentChoices[ticket.id] ?? '')
                          }
                          onClick={() => saveAssignment(ticket.id)}
                          className="min-w-20 rounded-lg bg-purple-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {savingId === ticket.id ? 'Saving...' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs text-slate-500 sm:px-6">
            <span>
              Showing {filteredTickets.length} of {tickets.length} tickets
            </span>
            <span>
              {selectedTickets.length} selected
            </span>
          </div>
        </section>

        {agents.length === 0 && !loading && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <p className="font-bold">No active agents available</p>
            <p className="mt-1">
              No active users with the ROLE_AGENT role were found. Activate an agent account before assigning tickets.
            </p>
          </div>
        )}
      </div>
    </main>
  )
}

function SummaryCard({
  title,
  value,
  description,
  icon,
  iconBg,
  iconColor
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold ${iconBg} ${iconColor}`}>
          {icon}
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ value }) {
  const styles = {
    OPEN: 'bg-blue-50 text-blue-700 ring-blue-200',
    IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-amber-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    CLOSED: 'bg-slate-100 text-slate-600 ring-slate-200'
  }

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${styles[value] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
      {(value || 'UNKNOWN').replaceAll('_', ' ')}
    </span>
  )
}

function PriorityBadge({ value }) {
  const styles = {
    LOW: 'bg-slate-100 text-slate-600',
    MEDIUM: 'bg-blue-50 text-blue-700',
    HIGH: 'bg-orange-50 text-orange-700',
    URGENT: 'bg-red-50 text-red-700'
  }

  return (
    <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${styles[value] || 'bg-slate-100 text-slate-600'}`}>
      {value || 'N/A'}
    </span>
  )
}

function LoadingMessage({ text }) {
  return (
    <div className="flex items-center justify-center gap-3 text-sm text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-purple-200 border-t-purple-700" />
      {text}
    </div>
  )
}

function EmptyState({ title, description }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-400">
        ◇
      </div>
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  )
}
