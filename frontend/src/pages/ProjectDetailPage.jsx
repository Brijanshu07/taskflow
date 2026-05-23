import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { formatDate, projectStatusConfig, priorityConfig, statusConfig, getInitials, getAvatarColor } from '../utils/helpers'
import {
  ArrowLeft, Plus, Users, Calendar, Edit, Trash2, UserPlus,
  UserMinus, Loader, FolderKanban, CheckSquare
} from 'lucide-react'
import Modal from '../components/shared/Modal'
import ProjectForm from '../components/projects/ProjectForm'
import TaskForm from '../components/tasks/TaskForm'
import TaskCard from '../components/tasks/TaskCard'

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'in-review', label: 'In Review' },
  { key: 'done', label: 'Done' },
]

export default function ProjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [editTask, setEditTask] = useState(null)
  const [showMembersModal, setShowMembersModal] = useState(false)
  const [addingMember, setAddingMember] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [activeTab, setActiveTab] = useState('board')

  const fetchData = async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/tasks', { params: { project: id } }),
      ])
      setProject(projRes.data.project)
      setTasks(taskRes.data.tasks)
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 403) {
        toast.error('Project not found or access denied')
        navigate('/projects')
      }
    } finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [id])

  useEffect(() => {
    if (showMembersModal) {
      api.get('/users').then(r => setUsers(r.data.users)).catch(() => {})
    }
  }, [showMembersModal])

  const canManage = project && (isAdmin || project.owner?._id === user._id || project.owner === user._id)

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and ALL its tasks?')) return
    try {
      await api.delete(`/projects/${id}`)
      toast.success('Project deleted')
      navigate('/projects')
    } catch { toast.error('Failed to delete project') }
  }

  const handleAddMember = async () => {
    if (!selectedUserId) return
    setAddingMember(true)
    try {
      const { data } = await api.post(`/projects/${id}/members`, { userId: selectedUserId })
      setProject(data.project)
      setSelectedUserId('')
      toast.success('Member added')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member')
    } finally { setAddingMember(false) }
  }

  const handleRemoveMember = async (userId) => {
    try {
      const { data } = await api.delete(`/projects/${id}/members/${userId}`)
      setProject(data.project)
      toast.success('Member removed')
    } catch { toast.error('Failed to remove member') }
  }

  const onTaskSaved = (task, isEdit) => {
    if (isEdit) {
      setTasks(t => t.map(tk => tk._id === task._id ? task : tk))
    } else {
      setTasks(t => [task, ...t])
    }
    setShowTaskModal(false)
    setEditTask(null)
  }

  const onTaskDeleted = (taskId) => {
    setTasks(t => t.filter(tk => tk._id !== taskId))
  }

  const onTaskStatusChange = (taskId, newStatus) => {
    setTasks(t => t.map(tk => tk._id === taskId ? { ...tk, status: newStatus } : tk))
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader size={24} className="animate-spin text-vivid" />
    </div>
  )
  if (!project) return null

  const sc = projectStatusConfig[project.status]
  const pc = priorityConfig[project.priority]
  const allMembers = [
    { user: project.owner, role: 'owner' },
    ...(project.members || []),
  ]
  const nonMembers = users.filter(u =>
    u._id !== project.owner?._id &&
    !project.members?.some(m => m.user?._id === u._id || m.user === u._id)
  )

  return (
    <div className="p-5 max-w-7xl mx-auto">
      <div className="flex items-center gap-2 mb-5">
        <Link to="/projects" className="btn-ghost p-1.5"><ArrowLeft size={18} /></Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="page-title truncate">{project.name}</h1>
            <span className={`badge ${sc?.color}`}>{sc?.label}</span>
            <span className={`badge ${pc?.color}`}>{pc?.label}</span>
          </div>
          {project.description && <p className="text-ink-400 text-sm mt-0.5">{project.description}</p>}
        </div>
        {canManage && (
          <div className="flex items-center gap-2 flex-shrink-0">
            <button onClick={() => setShowMembersModal(true)} className="btn-secondary flex items-center gap-1.5 text-sm py-1.5">
              <Users size={14} /> Members
            </button>
            <button onClick={() => setShowEditModal(true)} className="btn-secondary p-2"><Edit size={15} /></button>
            <button onClick={handleDeleteProject} className="btn-ghost p-2 text-rose hover:bg-rose/10"><Trash2 size={15} /></button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Tasks', value: project.taskCounts?.total ?? 0 },
          { label: 'In Progress', value: project.taskCounts?.['in-progress'] ?? 0 },
          { label: 'Done', value: project.taskCounts?.done ?? 0 },
          { label: 'Due Date', value: project.dueDate ? formatDate(project.dueDate) : '—' },
        ].map(({ label, value }) => (
          <div key={label} className="card py-3">
            <p className="text-ink-50 font-semibold text-lg">{value}</p>
            <p className="text-ink-400 text-xs">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-1 bg-ink-800 rounded-lg p-0.5">
          {['board', 'list'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all capitalize ${
                activeTab === tab ? 'bg-ink-600 text-ink-100' : 'text-ink-400 hover:text-ink-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <button
          onClick={() => { setEditTask(null); setShowTaskModal(true) }}
          className="btn-primary flex items-center gap-1.5 text-sm py-1.5"
        >
          <Plus size={15} /> Add Task
        </button>
      </div>

      {activeTab === 'board' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.status === col.key)
            const sc = statusConfig[col.key]
            return (
              <div key={col.key} className="bg-ink-900/50 border border-ink-700/50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`badge ${sc?.color} text-xs`}>{col.label}</span>
                  </div>
                  <span className="text-ink-500 text-xs font-mono">{colTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {colTasks.map(task => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      onEdit={(t) => { setEditTask(t); setShowTaskModal(true) }}
                      onDelete={onTaskDeleted}
                      onStatusChange={onTaskStatusChange}
                      projectMembers={allMembers}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <div className="text-center py-6 text-ink-600 text-xs">
                      No tasks here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-700">
                {['Title', 'Status', 'Priority', 'Assignee', 'Due Date', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-ink-400 text-xs font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-ink-500">No tasks yet</td></tr>
              ) : tasks.map(task => {
                const tsc = statusConfig[task.status]
                const tpc = priorityConfig[task.priority]
                return (
                  <tr key={task._id} className="border-b border-ink-800 hover:bg-ink-800/40 transition-colors group">
                    <td className="px-4 py-3">
                      <p className="text-ink-200 font-medium truncate max-w-[200px]">{task.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${tsc?.color}`}>{tsc?.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${tpc?.color}`}>{tpc?.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      {task.assignee ? (
                        <div className="flex items-center gap-1.5">
                          <div className={`w-5 h-5 ${getAvatarColor(task.assignee.name)} rounded-full flex items-center justify-center text-white flex-shrink-0`} style={{ fontSize: '8px', fontWeight: 700 }}>
                            {getInitials(task.assignee.name)}
                          </div>
                          <span className="text-ink-300 text-xs truncate max-w-[80px]">{task.assignee.name}</span>
                        </div>
                      ) : <span className="text-ink-600 text-xs">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3 text-ink-400 text-xs">{formatDate(task.dueDate)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => { setEditTask(task); setShowTaskModal(true) }}
                        className="opacity-0 group-hover:opacity-100 btn-ghost py-1 text-xs"
                      >
                        <Edit size={12} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showEditModal && (
        <Modal onClose={() => setShowEditModal(false)} title="Edit Project">
          <ProjectForm
            project={project}
            onSaved={(p) => { setProject(prev => ({ ...prev, ...p })); setShowEditModal(false) }}
            onCancel={() => setShowEditModal(false)}
          />
        </Modal>
      )}

      {showTaskModal && (
        <Modal onClose={() => { setShowTaskModal(false); setEditTask(null) }} title={editTask ? 'Edit Task' : 'New Task'} size="lg">
          <TaskForm
            task={editTask}
            projectId={id}
            projectMembers={allMembers}
            onSaved={onTaskSaved}
            onCancel={() => { setShowTaskModal(false); setEditTask(null) }}
          />
        </Modal>
      )}

      {showMembersModal && (
        <Modal onClose={() => setShowMembersModal(false)} title="Manage Members">
          <div className="space-y-4">
            {canManage && (
              <div className="flex gap-2">
                <select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  className="input-field flex-1 appearance-none text-sm"
                >
                  <option value="">Select a user to add...</option>
                  {nonMembers.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                  ))}
                </select>
                <button
                  onClick={handleAddMember}
                  disabled={!selectedUserId || addingMember}
                  className="btn-primary flex items-center gap-1.5 text-sm"
                >
                  {addingMember ? <Loader size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  Add
                </button>
              </div>
            )}
            <div className="space-y-2">
              <p className="text-xs text-ink-500 font-medium uppercase tracking-wide">Current Members</p>
              {allMembers.map(m => {
                const memberUser = m.user
                if (!memberUser) return null
                return (
                  <div key={memberUser._id} className="flex items-center gap-3 p-2.5 rounded-lg bg-ink-800">
                    <div className={`w-8 h-8 ${getAvatarColor(memberUser.name)} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                      {getInitials(memberUser.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-ink-100 text-sm font-medium truncate">{memberUser.name}</p>
                      <p className="text-ink-400 text-xs truncate">{memberUser.email}</p>
                    </div>
                    <span className="badge text-ink-400 bg-ink-700 text-xs capitalize">{m.role}</span>
                    {canManage && m.role !== 'owner' && (
                      <button
                        onClick={() => handleRemoveMember(memberUser._id)}
                        className="text-rose hover:bg-rose/10 p-1 rounded transition-colors"
                      >
                        <UserMinus size={14} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
