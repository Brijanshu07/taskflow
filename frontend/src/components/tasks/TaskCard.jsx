import { useState } from 'react'
import api from '../../utils/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { formatDate, isOverdue, priorityConfig, statusConfig, getInitials, getAvatarColor } from '../../utils/helpers'
import { Calendar, Trash2, Edit, ChevronDown, Tag } from 'lucide-react'

const STATUS_NEXT = {
  todo: 'in-progress',
  'in-progress': 'in-review',
  'in-review': 'done',
  done: 'todo',
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const { user, isAdmin } = useAuth()
  const [changing, setChanging] = useState(false)

  const pc = priorityConfig[task.priority]
  const sc = statusConfig[task.status]
  const overdue = isOverdue(task.dueDate, task.status)

  const canDelete = isAdmin || task.reporter?._id === user._id || task.reporter === user._id

  const handleStatusChange = async (newStatus) => {
    setChanging(true)
    try {
      await api.put(`/tasks/${task._id}`, { status: newStatus })
      onStatusChange(task._id, newStatus)
    } catch {
      toast.error('Failed to update status')
    } finally { setChanging(false) }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return
    try {
      await api.delete(`/tasks/${task._id}`)
      toast.success('Task deleted')
      onDelete(task._id)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task')
    }
  }

  return (
    <div className={`bg-ink-800 border rounded-lg p-3 group transition-all duration-150 hover:border-ink-500 ${overdue ? 'border-rose/40' : 'border-ink-700'}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-ink-100 text-sm font-medium leading-snug flex-1">{task.title}</p>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          <button onClick={() => onEdit(task)} className="p-1 text-ink-400 hover:text-ink-100 hover:bg-ink-700 rounded">
            <Edit size={12} />
          </button>
          {canDelete && (
            <button onClick={handleDelete} className="p-1 text-ink-400 hover:text-rose hover:bg-rose/10 rounded">
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      {task.description && (
        <p className="text-ink-500 text-xs mb-2 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className={`badge text-[10px] ${pc?.color}`}>{pc?.label}</span>
        {task.tags?.slice(0, 2).map(tag => (
          <span key={tag} className="badge text-[10px] text-ink-400 bg-ink-700">
            <Tag size={8} />{tag}
          </span>
        ))}
        {overdue && <span className="badge text-[10px] text-rose bg-rose/10">Overdue</span>}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {task.assignee ? (
            <div className={`w-5 h-5 ${getAvatarColor(task.assignee.name)} rounded-full flex items-center justify-center text-white flex-shrink-0`}
              title={task.assignee.name}
              style={{ fontSize: '7px', fontWeight: 700 }}>
              {getInitials(task.assignee.name)}
            </div>
          ) : (
            <div className="w-5 h-5 bg-ink-700 rounded-full border border-ink-600 border-dashed" title="Unassigned" />
          )}
          {task.dueDate && (
            <div className={`flex items-center gap-1 text-[10px] ${overdue ? 'text-rose' : 'text-ink-500'}`}>
              <Calendar size={9} />
              {formatDate(task.dueDate)}
            </div>
          )}
        </div>

        <select
          value={task.status}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={changing}
          className={`text-[10px] font-medium px-1.5 py-0.5 rounded border-0 outline-none cursor-pointer transition-colors ${sc?.color} bg-transparent`}
          onClick={e => e.stopPropagation()}
        >
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="in-review">In Review</option>
          <option value="done">Done</option>
        </select>
      </div>
    </div>
  )
}
