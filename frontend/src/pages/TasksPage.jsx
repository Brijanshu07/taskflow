import { useEffect, useState, useCallback } from 'react'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { formatDate, isOverdue, priorityConfig, statusConfig, getInitials, getAvatarColor } from '../utils/helpers'
import {
  Plus, Search, Filter, CheckSquare, Calendar, Tag,
  Edit, Trash2, Loader, AlertTriangle, User
} from 'lucide-react'
import Modal from '../components/shared/Modal'
import TaskForm from '../components/tasks/TaskForm'

export default function TasksPage() {
  const { user, isAdmin } = useAuth()
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', priority: '', project: '', assignee: '', overdue: '' })
  const [showModal, setShowModal] = useState(false)
  const [editTask, setEditTask] = useState(null)
  const [projectMembers, setProjectMembers] = useState([])

  const fetchTasks = useCallback(async () => {
    try {
      const params = { limit: 100 }
      if (search) params.search = search
      if (filters.status) params.status = filters.status
      if (filters.priority) params.priority = filters.priority
      if (filters.project) params.project = filters.project
      if (filters.assignee === 'me') params.assignee = 'me'
      if (filters.overdue === 'true') params.overdue = 'true'
      const { data } = await api.get('/tasks', { params })
      setTasks(data.tasks)
    } catch { toast.error('Failed to load tasks') }
    finally { setLoading(false) }
  }, [search, filters])

  useEffect(() => {
    api.get('/projects', { params: { limit: 100 } })
      .then(r => setProjects(r.data.projects))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (filters.project) {
      api.get(`/projects/${filters.project}`)
        .then(r => {
          const proj = r.data.project
          const members = [
            { user: proj.owner, role: 'owner' },
            ...(proj.members || []),
          ]
          setProjectMembers(members)
        })
        .catch(() => setProjectMembers([]))
    } else {
      setProjectMembers([])
    }
  }, [filters.project])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const setFilter = (key) => (e) => setFilters(f => ({ ...f, [key]: e.target.value }))

  const clearFilters = () => {
    setFilters({ status: '', priority: '', project: '', assignee: '', overdue: '' })
    setSearch('')
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (search ? 1 : 0)

  const onTaskSaved = (task, isEdit) => {
    if (isEdit) {
      setTasks(t => t.map(tk => tk._id === task._id ? task : tk))
    } else {
      setTasks(t => [task, ...t])
    }
    setShowModal(false)
    setEditTask(null)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return
    try {
      await api.delete(`/tasks/${id}`)
      toast.success('Task deleted')
      setTasks(t => t.filter(tk => tk._id !== id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task')
    }
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus })
      setTasks(t => t.map(tk => tk._id === taskId ? { ...tk, status: newStatus } : tk))
    } catch { toast.error('Failed to update status') }
  }

  const canDelete = (task) =>
    isAdmin || task.reporter?._id === user._id || task.reporter === user._id

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="text-ink-400 text-sm mt-0.5">{tasks.length} task{tasks.length !== 1 ? 's' : ''} found</p>
        </div>
        <button
          onClick={() => { setEditTask(null); setShowModal(true) }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="glass rounded-xl p-4 mb-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9 py-2"
            />
          </div>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="btn-ghost text-sm flex items-center gap-1.5">
              <Filter size={14} /> Clear ({activeFilterCount})
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {[
            { key: 'status', label: 'Status', options: [['', 'All Status'], ['todo', 'To Do'], ['in-progress', 'In Progress'], ['in-review', 'In Review'], ['done', 'Done']] },
            { key: 'priority', label: 'Priority', options: [['', 'All Priority'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['critical', 'Critical']] },
            { key: 'assignee', label: 'Assignee', options: [['', 'All Assignees'], ['me', 'Assigned to Me']] },
            { key: 'overdue', label: 'Overdue', options: [['', 'All Tasks'], ['true', 'Overdue Only']] },
          ].map(({ key, options }) => (
            <select
              key={key}
              value={filters[key]}
              onChange={setFilter(key)}
              className="input-field py-2 text-sm appearance-none cursor-pointer"
            >
              {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}
          <select
            value={filters.project}
            onChange={setFilter('project')}
            className="input-field py-2 text-sm appearance-none cursor-pointer"
          >
            <option value="">All Projects</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader size={24} className="animate-spin text-vivid" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16 text-ink-500">
          <CheckSquare size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No tasks found</p>
          <p className="text-sm mt-1">
            {activeFilterCount > 0 ? 'Try adjusting your filters' : 'Create your first task to get started'}
          </p>
          {activeFilterCount === 0 && (
            <button onClick={() => setShowModal(true)} className="btn-primary mt-4">
              <Plus size={15} className="inline mr-1.5" />Create Task
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map(task => {
            const sc = statusConfig[task.status]
            const pc = priorityConfig[task.priority]
            const overdue = isOverdue(task.dueDate, task.status)
            return (
              <div
                key={task._id}
                className={`card-hover group flex items-start gap-3 p-3.5 ${overdue ? 'border-rose/30' : ''}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-ink-100 font-medium text-sm">{task.title}</p>
                    {overdue && (
                      <span className="badge text-rose bg-rose/10 text-[10px]">
                        <AlertTriangle size={9} /> Overdue
                      </span>
                    )}
                  </div>
                  {task.description && (
                    <p className="text-ink-500 text-xs mt-0.5 line-clamp-1">{task.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className={`badge text-[10px] ${sc?.color}`}>{sc?.label}</span>
                    <span className={`badge text-[10px] ${pc?.color}`}>{pc?.label}</span>
                    {task.project && (
                      <span className="badge text-[10px] text-ink-400 bg-ink-700">
                        {task.project.name}
                      </span>
                    )}
                    {task.tags?.slice(0, 2).map(tag => (
                      <span key={tag} className="badge text-[10px] text-ink-500 bg-ink-800">
                        <Tag size={8} />{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  {task.assignee ? (
                    <div className="flex items-center gap-1.5 text-xs text-ink-400">
                      <div className={`w-5 h-5 ${getAvatarColor(task.assignee.name)} rounded-full flex items-center justify-center text-white flex-shrink-0`}
                        style={{ fontSize: '7px', fontWeight: 700 }}>
                        {getInitials(task.assignee.name)}
                      </div>
                      <span className="hidden sm:block text-xs">{task.assignee.name}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-ink-600 text-xs">
                      <User size={12} /> <span className="hidden sm:block">Unassigned</span>
                    </div>
                  )}

                  {task.dueDate && (
                    <div className={`hidden sm:flex items-center gap-1 text-xs ${overdue ? 'text-rose' : 'text-ink-500'}`}>
                      <Calendar size={11} />
                      {formatDate(task.dueDate)}
                    </div>
                  )}

                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task._id, e.target.value)}
                    className={`text-xs font-medium px-2 py-1 rounded-lg border border-transparent cursor-pointer transition-colors ${sc?.color} bg-transparent outline-none`}
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="in-review">In Review</option>
                    <option value="done">Done</option>
                  </select>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditTask(task); setShowModal(true) }}
                      className="p-1.5 text-ink-400 hover:text-ink-100 hover:bg-ink-700 rounded-lg"
                    >
                      <Edit size={13} />
                    </button>
                    {canDelete(task) && (
                      <button
                        onClick={() => handleDelete(task._id)}
                        className="p-1.5 text-ink-400 hover:text-rose hover:bg-rose/10 rounded-lg"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <Modal
          onClose={() => { setShowModal(false); setEditTask(null) }}
          title={editTask ? 'Edit Task' : 'New Task'}
          size="lg"
        >
          <TaskForm
            task={editTask}
            projectId={filters.project || editTask?.project?._id || editTask?.project}
            projectMembers={projectMembers}
            onSaved={onTaskSaved}
            onCancel={() => { setShowModal(false); setEditTask(null) }}
          />
        </Modal>
      )}
    </div>
  )
}
