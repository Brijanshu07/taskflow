import { useState, useEffect } from 'react'
import api from '../../utils/api'
import toast from 'react-hot-toast'
import { Loader } from 'lucide-react'

const PROJECT_COLORS = [
  '#7c6af7', '#38bdf8', '#22c55e', '#f59e0b', '#f43f5e',
  '#a855f7', '#14b8a6', '#f97316', '#ec4899', '#84cc16',
]

export default function ProjectForm({ project, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'active',
    priority: 'medium',
    dueDate: '',
    color: '#7c6af7',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (project) {
      setForm({
        name: project.name || '',
        description: project.description || '',
        status: project.status || 'active',
        priority: project.priority || 'medium',
        dueDate: project.dueDate ? project.dueDate.slice(0, 10) : '',
        color: project.color || '#7c6af7',
      })
    }
  }, [project])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Project name is required'
    else if (form.name.trim().length < 3) e.name = 'Name must be at least 3 characters'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const payload = { ...form, name: form.name.trim() }
      if (!payload.dueDate) delete payload.dueDate
      let data
      if (project) {
        const res = await api.put(`/projects/${project._id}`, payload)
        data = res.data.project
      } else {
        const res = await api.post('/projects', payload)
        data = res.data.project
      }
      toast.success(project ? 'Project updated' : 'Project created')
      onSaved(data, !!project)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Project Name *</label>
        <input
          type="text"
          placeholder="e.g. Website Redesign"
          value={form.name}
          onChange={set('name')}
          className={`input-field ${errors.name ? 'border-rose' : ''}`}
        />
        {errors.name && <p className="text-rose text-xs mt-1">{errors.name}</p>}
      </div>

      <div>
        <label className="label">Description</label>
        <textarea
          placeholder="What is this project about?"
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
            <option value="active">Active</option>
            <option value="on-hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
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
        <label className="label">Due Date</label>
        <input
          type="date"
          value={form.dueDate}
          onChange={set('dueDate')}
          min={new Date().toISOString().slice(0, 10)}
          className="input-field"
        />
      </div>

      <div>
        <label className="label">Color</label>
        <div className="flex items-center gap-2 flex-wrap">
          {PROJECT_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => setForm(f => ({ ...f, color }))}
              className={`w-7 h-7 rounded-lg transition-transform ${form.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-ink-800 scale-110' : 'hover:scale-105'}`}
              style={{ background: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
          {loading ? <Loader size={15} className="animate-spin" /> : null}
          {project ? 'Save Changes' : 'Create Project'}
        </button>
      </div>
    </form>
  )
}
