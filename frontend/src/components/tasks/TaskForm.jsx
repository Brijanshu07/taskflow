import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { Loader, X } from 'lucide-react'
import { getInitials, getAvatarColor } from '../../utils/helpers'

export default function TaskForm({ task, projectId, projectMembers = [], onSaved, onCancel }) {
  const [form, setForm] = useState({
    title: '', description: '', status: 'todo', priority: 'medium',
    assignee: '', dueDate: '', tags: '', estimatedHours: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'todo',
        priority: task.priority || 'medium',
        assignee: task.assignee?._id || task.assignee || '',
        dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
        tags: (task.tags || []).join(', '),
        estimatedHours: task.estimatedHours || '',
      })
    }
  }, [task])

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'Title is required'
    else if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        status: form.status,
        priority: form.priority,
        assignee: form.assignee || null,
        dueDate: form.dueDate || null,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
        project: projectId,
      }
      let data
      if (task) {
        const res = await api.put(`/tasks/${task._id}`, payload)
        data = res.data.task
      } else {
        const res = await api.post('/tasks', payload)
        data = res.data.task
      }
      toast.success(task ? 'Task updated' : 'Task created')
      onSaved(data, !!task)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task')
    } finally { setLoading(false) }
  }

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  const members = projectMembers.map(m => m.user).filter(Boolean)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Task Title *</label>
        <input
          type="text"
          placeholder="What needs to be done?"
          value={form.title}
          onChange={set('title')}
          className={`input-field ${errors.title ? 'border-rose' : ''}`}
        />
        {errors.title && <p className="text-rose text-xs mt-1">{errors.title}</p>}
      </div>

      <div>
        <label className="label">Description</label>
        <textarea
          placeholder="Add more details..."
          value={form.description}
          onChange={set('description')}
          rows={3}
          className="input-field resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Status</label>
          <select value={form.status} onChange={set('status')} className="input-field appearance-none cursor-pointer">
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="in-review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div>
          <label className="label">Priority</label>
          <select value={form.priority} onChange={set('priority')} className="input-field appearance-none cursor-pointer">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label">Assignee</label>
        <select value={form.assignee} onChange={set('assignee')} className="input-field appearance-none cursor-pointer">
          <option value="">Unassigned</option>
          {members.map(m => (
            <option key={m._id} value={m._id}>{m.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Due Date</label>
          <input
            type="date"
            value={form.dueDate}
            onChange={set('dueDate')}
            className="input-field"
          />
        </div>
        <div>
          <label className="label">Estimated Hours</label>
          <input
            type="number"
            placeholder="0"
            min="0"
            max="1000"
            value={form.estimatedHours}
            onChange={set('estimatedHours')}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="label">Tags <span className="text-ink-500 text-xs">(comma-separated)</span></label>
        <input
          type="text"
          placeholder="frontend, bug, urgent"
          value={form.tags}
          onChange={set('tags')}
          className="input-field"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
          {loading ? <Loader size={15} className="animate-spin" /> : null}
          {task ? 'Save Changes' : 'Create Task'}
        </button>
      </div>
    </form>
  )
}
