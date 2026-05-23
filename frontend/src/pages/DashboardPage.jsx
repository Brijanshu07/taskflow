import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { formatDate, isOverdue, priorityConfig, statusConfig, getInitials, getAvatarColor } from '../utils/helpers'
import {
  LayoutDashboard, CheckSquare, FolderKanban, AlertTriangle,
  TrendingUp, Clock, Users, ArrowRight, Loader
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const StatCard = ({ icon: Icon, label, value, sub, color = 'vivid', trend }) => {
  const colorMap = {
    vivid: 'text-vivid-light bg-vivid/10',
    grass: 'text-grass bg-grass/10',
    amber: 'text-amber bg-amber/10',
    rose: 'text-rose bg-rose/10',
    sky: 'text-sky bg-sky/10',
  }
  return (
    <div className="card animate-slide-up">
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon size={18} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-grass' : 'text-rose'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold text-ink-50">{value ?? '—'}</p>
        <p className="text-ink-400 text-sm mt-0.5">{label}</p>
        {sub && <p className="text-ink-500 text-xs mt-1">{sub}</p>}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="glass rounded-lg px-3 py-2 text-xs">
        <p className="text-ink-300">{label}</p>
        <p className="text-vivid-light font-semibold">{payload[0].value} tasks</p>
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, activityRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/activity'),
        ])
        setStats(statsRes.data)
        setActivity(activityRes.data.taskActivity || [])
      } catch {}
      finally { setLoading(false) }
    }
    fetchData()
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader size={24} className="animate-spin text-vivid" />
    </div>
  )

  const taskChartData = stats ? [
    { name: 'To Do', value: stats.tasksByStatus.todo, color: '#6b6b9a' },
    { name: 'In Progress', value: stats.tasksByStatus['in-progress'], color: '#38bdf8' },
    { name: 'In Review', value: stats.tasksByStatus['in-review'], color: '#f59e0b' },
    { name: 'Done', value: stats.tasksByStatus.done, color: '#22c55e' },
  ] : []

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="animate-fade-in">
        <h1 className="page-title">
          {new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'},&nbsp;
          <span className="text-gradient">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p className="text-ink-400 text-sm mt-1">Here's what's happening with your projects today.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FolderKanban} label="Total Projects" value={stats?.totalProjects} color="vivid" />
        <StatCard icon={CheckSquare} label="Total Tasks" value={stats?.totalTasks} color="sky" />
        <StatCard icon={AlertTriangle} label="Overdue Tasks" value={stats?.overdueTasks} color={stats?.overdueTasks > 0 ? 'rose' : 'grass'} />
        <StatCard
          icon={TrendingUp}
          label="Completion Rate"
          value={`${stats?.completionRate ?? 0}%`}
          color="grass"
          sub={`${stats?.tasksByStatus?.done ?? 0} of ${stats?.totalTasks ?? 0} done`}
        />
        {isAdmin && (
          <StatCard icon={Users} label="Total Users" value={stats?.totalUsers} color="amber" sub={`${stats?.activeUsers} active`} />
        )}
        <StatCard icon={Clock} label="My Open Tasks" value={stats?.myTasks} color="vivid" sub="assigned to you" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {activity.length > 0 && (
            <div className="card">
              <h2 className="section-title mb-4">Task Activity (last 30 days)</h2>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={activity} barSize={14}>
                  <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#6b6b9a' }} tickLine={false} axisLine={false}
                    tickFormatter={v => v.slice(5)} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: '#6b6b9a' }} tickLine={false} axisLine={false} width={24} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(124,106,247,0.08)' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {activity.map((_, i) => <Cell key={i} fill="#7c6af7" />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Task Breakdown</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {taskChartData.map(({ name, value, color }) => (
                <div key={name} className="flex items-center gap-3 bg-ink-800/50 rounded-lg p-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
                  <div>
                    <p className="text-ink-100 font-semibold text-lg leading-none">{value}</p>
                    <p className="text-ink-400 text-xs mt-0.5">{name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {stats?.upcomingDeadlines?.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="section-title text-base">Upcoming Deadlines</h2>
                <span className="badge text-amber bg-amber/10">{stats.upcomingDeadlines.length}</span>
              </div>
              <div className="space-y-2">
                {stats.upcomingDeadlines.map(task => (
                  <Link key={task._id} to="/tasks" className="block group">
                    <div className="flex items-start gap-2 p-2.5 rounded-lg hover:bg-ink-800 transition-colors">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber mt-1.5 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-ink-200 text-sm truncate group-hover:text-ink-50">{task.title}</p>
                        <p className="text-ink-500 text-xs mt-0.5">{formatDate(task.dueDate)}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {stats?.recentTasks?.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="section-title text-base">Recent Tasks</h2>
                <Link to="/tasks" className="text-xs text-vivid-light hover:text-vivid flex items-center gap-1">
                  View all <ArrowRight size={12} />
                </Link>
              </div>
              <div className="space-y-2">
                {stats.recentTasks.map(task => {
                  const sc = statusConfig[task.status]
                  return (
                    <div key={task._id} className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-ink-800 transition-colors">
                      <span className="text-xs mt-0.5 flex-shrink-0" style={{ color: sc?.color?.includes('grass') ? '#22c55e' : sc?.color?.includes('sky') ? '#38bdf8' : sc?.color?.includes('amber') ? '#f59e0b' : '#6b6b9a' }}>
                        {sc?.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-ink-200 text-sm truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-ink-500 text-xs">{task.project?.name}</span>
                          {task.assignee && (
                            <div className={`w-3.5 h-3.5 ${getAvatarColor(task.assignee.name)} rounded-full flex items-center justify-center text-white`}
                              style={{ fontSize: '7px', fontWeight: 700 }}>
                              {getInitials(task.assignee.name)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
