
import { useMemo } from 'react'

function AdminAIInsights({ tickets = [], users = [] }) {
  const insights = useMemo(() => {
    const allTickets = Array.isArray(tickets) ? tickets : []
    const allUsers = Array.isArray(users) ? users : []

    const count = status =>
      allTickets.filter(ticket => ticket.status === status).length

    const open = count('OPEN')
    const inProgress = count('IN_PROGRESS')
    const resolved = count('RESOLVED')
    const closed = count('CLOSED')
    const unassigned = allTickets.filter(
      ticket => ticket.assignedAgentId == null
    ).length

    const priorityCounts = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(priority => ({
      label: priority,
      total: allTickets.filter(ticket => ticket.priority === priority).length
    }))

    const agents = allUsers
      .filter(person => person.roles?.includes('ROLE_AGENT'))
      .map(agent => {
        const assigned = allTickets.filter(
          ticket => String(ticket.assignedAgentId) === String(agent.id)
        )

        const pending = assigned.filter(ticket =>
          ['OPEN', 'IN_PROGRESS'].includes(ticket.status)
        ).length

        return {
          ...agent,
          assigned: assigned.length,
          pending,
          resolved: assigned.filter(ticket =>
            ['RESOLVED', 'CLOSED'].includes(ticket.status)
          ).length
        }
      })
      .sort((a, b) => b.pending - a.pending)

    const slaBreached = allTickets.filter(ticket =>
      String(ticket.slaStatus || '').toUpperCase().includes('BREACHED')
    ).length

    const slaWarning = allTickets.filter(ticket =>
      String(ticket.slaStatus || '').toUpperCase().includes('WARNING')
    ).length

    const subjectMap = {}
    allTickets.forEach(ticket => {
      const subject = String(ticket.subject || '').trim()
      if (!subject) return
      const key = subject.toLowerCase()
      if (!subjectMap[key]) subjectMap[key] = { subject, count: 0 }
      subjectMap[key].count += 1
    })

    const recurringSubjects = Object.values(subjectMap)
      .filter(item => item.count > 1)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    const monthMap = {}
    allTickets.forEach(ticket => {
      if (!ticket.createdAt) return
      const date = new Date(ticket.createdAt)
      if (Number.isNaN(date.getTime())) return

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      monthMap[key] = (monthMap[key] || 0) + 1
    })

    const monthly = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, total]) => ({
        month: new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, {
          month: 'short',
          year: 'numeric'
        }),
        total
      }))

    const recommendations = []

    if (unassigned > 0) {
      recommendations.push({
        type: 'warning',
        title: 'Unassigned tickets need attention',
        description: `${unassigned} ticket(s) currently have no assigned agent. Assign them to reduce waiting time.`
      })
    }

    if (slaBreached > 0) {
      recommendations.push({
        type: 'danger',
        title: 'SLA breaches detected',
        description: `${slaBreached} ticket(s) have a breached SLA status. Review and prioritise them.`
      })
    }

    if (slaWarning > 0) {
      recommendations.push({
        type: 'warning',
        title: 'Tickets approaching SLA deadline',
        description: `${slaWarning} ticket(s) have a warning SLA status. Follow up before they breach.`
      })
    }

    if (agents.length > 0 && agents[0].pending > 0) {
      recommendations.push({
        type: 'info',
        title: 'Review agent workload',
        description: `${agents[0].name || 'An agent'} has the highest pending workload (${agents[0].pending} ticket(s)). Check workload distribution.`
      })
    }

    if (allTickets.length > 0 && unassigned === 0 && slaBreached === 0) {
      recommendations.push({
        type: 'success',
        title: 'No unassigned tickets or detected SLA breaches',
        description: 'Continue monitoring ticket assignments and SLA status.'
      })
    }

    return {
      total: allTickets.length,
      open,
      inProgress,
      resolved,
      closed,
      unassigned,
      priorityCounts,
      agents,
      slaBreached,
      slaWarning,
      recurringSubjects,
      monthly,
      recommendations
    }
  }, [tickets, users])

  const maxPriority = Math.max(
    ...insights.priorityCounts.map(item => item.total),
    1
  )

  const maxMonthly = Math.max(
    ...insights.monthly.map(item => item.total),
    1
  )

  const maxAgent = Math.max(
    ...insights.agents.map(agent => agent.pending),
    1
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-100">
              <span>✦</span>
              SUPPORT INTELLIGENCE
            </div>
            <h3 className="text-2xl font-extrabold sm:text-3xl">
              AI Insights Dashboard
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">
              Understand ticket trends, agent workload, priority distribution
              and potential support risks from your current system data.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Analysed tickets
            </p>
            <p className="mt-2 text-4xl font-extrabold">
              {insights.total}
            </p>
            <p className="mt-1 text-xs text-indigo-200">
              Current ticket records
            </p>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InsightStat
          title="Open Tickets"
          value={insights.open}
          description="Waiting for action"
          icon="◷"
          color="amber"
        />
        <InsightStat
          title="In Progress"
          value={insights.inProgress}
          description="Currently being handled"
          icon="↗"
          color="blue"
        />
        <InsightStat
          title="Resolved Tickets"
          value={insights.resolved + insights.closed}
          description="Resolved or closed"
          icon="✓"
          color="emerald"
        />
        <InsightStat
          title="Unassigned"
          value={insights.unassigned}
          description="Need agent assignment"
          icon="!"
          color="red"
        />
      </div>

      {/* Priority and status */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Priority Analysis">
          <p className="mb-5 text-sm text-slate-500">
            Distribution of tickets by priority level.
          </p>

          <div className="space-y-5">
            {insights.priorityCounts.map(item => {
              const styles = {
                CRITICAL: 'bg-red-500',
                HIGH: 'bg-orange-500',
                MEDIUM: 'bg-amber-500',
                LOW: 'bg-emerald-500'
              }

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-semibold text-slate-700">
                      {item.label}
                    </span>
                    <span className="font-bold text-slate-900">
                      {item.total}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${styles[item.label]}`}
                      style={{
                        width: `${item.total / maxPriority * 100}%`
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        <Panel title="Ticket Status Overview">
          <div className="grid grid-cols-2 gap-3">
            <StatusMetric label="Open" value={insights.open} color="amber" />
            <StatusMetric label="In Progress" value={insights.inProgress} color="blue" />
            <StatusMetric label="Resolved" value={insights.resolved} color="emerald" />
            <StatusMetric label="Closed" value={insights.closed} color="slate" />
          </div>

          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold text-slate-600">
                Completed tickets
              </span>
              <span className="font-bold text-slate-900">
                {insights.resolved + insights.closed} / {insights.total}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{
                  width: `${insights.total
                    ? ((insights.resolved + insights.closed) / insights.total) * 100
                    : 0}%`
                }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Resolved and closed tickets compared with all tickets.
            </p>
          </div>
        </Panel>
      </div>

      {/* Agent workload */}
      <Panel title="Agent Workload Insights">
        <p className="mb-5 text-sm text-slate-500">
          Agents are ordered by the number of pending tickets assigned to them.
        </p>

        {insights.agents.length === 0 ? (
          <Empty />
        ) : (
          <div className="space-y-5">
            {insights.agents.map(agent => (
              <div key={agent.id}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {agent.name || `Agent ${agent.id}`}
                    </p>
                    <p className="text-xs text-slate-500">{agent.email}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-violet-700">
                      {agent.pending} pending
                    </p>
                    <p className="text-xs text-slate-500">
                      {agent.assigned} assigned · {agent.resolved} completed
                    </p>
                  </div>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500"
                    style={{
                      width: `${agent.pending / maxAgent * 100}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* SLA */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="SLA Risk Overview">
          <div className="grid grid-cols-2 gap-4">
            <StatusMetric
              label="Breached"
              value={insights.slaBreached}
              color="red"
            />
            <StatusMetric
              label="Warning"
              value={insights.slaWarning}
              color="amber"
            />
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            SLA counts are calculated only when the ticket data includes an
            `slaStatus` field with WARNING or BREACHED values.
          </p>
        </Panel>

        <Panel title="Recurring Ticket Subjects">
          {insights.recurringSubjects.length === 0 ? (
            <Empty message="No repeated ticket subjects found." />
          ) : (
            <div className="space-y-3">
              {insights.recurringSubjects.map((item, index) => (
                <div
                  key={item.subject}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-sm font-bold text-violet-700">
                      {index + 1}
                    </span>
                    <p className="truncate text-sm font-semibold text-slate-700">
                      {item.subject}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-700">
                    {item.count} times
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Monthly trends */}
      <Panel title="Monthly Ticket Trends">
        <p className="mb-5 text-sm text-slate-500">
          Ticket creation activity over the latest available months.
        </p>

        {insights.monthly.length === 0 ? (
          <Empty message="No ticket creation dates available." />
        ) : (
          <div className="space-y-4">
            {insights.monthly.map(item => (
              <div key={item.month}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-semibold text-slate-700">
                    {item.month}
                  </span>
                  <span className="font-bold text-slate-900">
                    {item.total}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600"
                    style={{
                      width: `${item.total / maxMonthly * 100}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {/* Recommendations */}
      <Panel title="Support Recommendations">
        <p className="mb-5 text-sm text-slate-500">
          Suggested actions based on the available ticket and SLA data.
        </p>

        {insights.recommendations.length === 0 ? (
          <Empty message="Not enough ticket activity to generate recommendations." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {insights.recommendations.map((item, index) => {
              const styles = {
                danger: 'border-red-200 bg-red-50 text-red-700',
                warning: 'border-amber-200 bg-amber-50 text-amber-700',
                info: 'border-blue-200 bg-blue-50 text-blue-700',
                success: 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }

              return (
                <div
                  key={`${item.title}-${index}`}
                  className={`rounded-xl border p-4 ${styles[item.type]}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg">✦</span>
                    <div>
                      <h4 className="text-sm font-bold">{item.title}</h4>
                      <p className="mt-2 text-sm leading-6 opacity-90">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Panel>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <p className="text-sm font-semibold text-indigo-900">
          About these insights
        </p>
        <p className="mt-1 text-xs leading-5 text-indigo-700">
          These insights are calculated from existing SupportAI records in the
          browser. They are data-driven summaries and recommendations, not
          responses generated by a new AI model.
        </p>
      </div>
    </div>
  )
}

function InsightStat({ title, value, description, icon, color }) {
  const styles = {
    amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700'
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${styles[color]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-4 text-3xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  )
}

function StatusMetric({ label, value, color }) {
  const styles = {
    amber: 'border-amber-100 bg-amber-50 text-amber-700',
    blue: 'border-blue-100 bg-blue-50 text-blue-700',
    emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    slate: 'border-slate-200 bg-slate-50 text-slate-700',
    red: 'border-red-100 bg-red-50 text-red-700'
  }

  return (
    <div className={`rounded-xl border p-4 ${styles[color]}`}>
      <p className="text-xs font-semibold opacity-80">{label}</p>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="mb-5 border-b border-slate-100 pb-4 text-lg font-bold text-slate-900">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Empty({ message = 'No records found.' }) {
  return (
    <p className="py-8 text-center text-sm text-slate-400">
      {message}
    </p>
  )
}

export default AdminAIInsights
