import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { formatDate, projectStatusConfig, priorityConfig, getInitials, getAvatarColor, truncate } from '../utils/helpers'
import {
  Plus, Search, FolderKanban, Users, Calendar, MoreVertical,
  Trash2, Edit, Loader, ChevronRight, Filter
} from 'lucide-react'
import Modal from '../components/shared/Modal'
import ProjectForm from '../components/projects/ProjectForm'

export default function ProjectsPage() {
  const { user, isAdmin } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editProject, setEditProject] = useState(null)
  const [menuOpen, setMenuOpen] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const fetchProjects = async () => {
    try {
      const params = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      const { data } = await api.get('/projects', { params })
      setProjects(data.projects)
    } catch { toast.error('Failed to load projects') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchProjects() }, [search, statusFilter])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project and all its tasks? This cannot be undone.')) return
    setDeleting(id)
    try {
      await api.delete(`/projects/${id}`)
      toast.success('Project deleted')
      setProjects(p => p.filter(pr => pr._id !== id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project')
    } finally { setDeleting(null) }
  }

  const onSaved = (project, isEdit) => {
    if (isEdit) {
      setProjects(p => p.map(pr => pr._id === project._id ? { ...pr, ...project } : pr))
    } else {
      setProjects(p => [project, ...p])
    }
    setShowModal(false)
    setEditProject(null)
  }

  const canManage = (project) =>
    isAdmin || project.owner?._id === user._id || project.owner === user._id

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="text-ink-400 text-sm mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''} total</p>
        </div>
        <button onClick={() => { setEditProject(null); setShowModal(true) }} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> New Project
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9 py-2"
          />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input-field pl-9 py-2 pr-8 appearance-none cursor-pointer min-w-[140px]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="on-hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><Loader size={24} className="animate-spin text-vivid" /></div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16 text-ink-500">
          <FolderKanban size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No projects found</p>
          <p className="text-sm mt-1">Create your first project to get started</p>
          <button onClick={() => setShowModal(true)} className="btn-primary mt-4">
            <Plus size={15} className="inline mr-1.5" />Create Project
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map(project => {
            const sc = projectStatusConfig[project.status]
            const pc = priorityConfig[project.priority]
            const progress = project.taskCounts?.total > 0
              ? Math.round((project.taskCounts.done / project.taskCounts.total) * 100)
              : 0
            return (
              <div key={project._id} className="card-hover group relative animate-fade-in" style={{ borderLeftColor: project.color, borderLeftWidth: '3px' }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${project.color}22` }}>
                      <FolderKanban size={15} style={{ color: project.color }} />
                    </div>
                    <Link to={`/projects/${project._id}`} className="font-semibold text-ink-100 hover:text-ink-50 truncate text-sm">
                      {project.name}
                    </Link>
                  </div>
                  {canManage(project) && (
                    <div className="relative flex-shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === project._id ? null : project._id) }}
                        className="btn-ghost p-1.5 opacity-0 group-hover:opacity-100"
                      >
                        <MoreVertical size={15} />
                      </button>
                      {menuOpen === project._id && (
                        <div className="absolute right-0 top-8 glass rounded-lg shadow-xl z-10 min-w-[130px] py-1 animate-scale-in">
                          <button
                            onClick={() => { setEditProject(project); setShowModal(true); setMenuOpen(null) }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-ink-300 hover:text-ink-100 hover:bg-ink-700"
                          >
                            <Edit size={13} /> Edit
                          </button>
                          <button
                            onClick={() => { handleDelete(project._id); setMenuOpen(null) }}
                            disabled={deleting === project._id}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose hover:bg-rose/10"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {project.description && (
                  <p className="text-ink-400 text-xs mb-3 leading-relaxed">{truncate(project.description, 80)}</p>
                )}

                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <span className={`badge ${sc?.color}`}>{sc?.label}</span>
                  <span className={`badge ${pc?.color}`}>{pc?.label}</span>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs text-ink-400 mb-1">
                    <span>{project.taskCounts?.done ?? 0} / {project.taskCounts?.total ?? 0} tasks</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 bg-ink-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progress}%`, background: project.color }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-500">
                  <div className="flex items-center gap-1">
                    <Users size={11} />
                    <span>{(project.members?.length ?? 0) + 1} member{project.members?.length !== 0 ? 's' : ''}</span>
                  </div>
                  {project.dueDate && (
                    <div className="flex items-center gap-1">
                      <Calendar size={11} />
                      <span>{formatDate(project.dueDate)}</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/projects/${project._id}`}
                  className="mt-3 flex items-center gap-1 text-xs text-vivid/60 hover:text-vivid-light transition-colors"
                >
                  View project <ChevronRight size={12} />
                </Link>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <Modal onClose={() => { setShowModal(false); setEditProject(null) }} title={editProject ? 'Edit Project' : 'New Project'}>
          <ProjectForm
            project={editProject}
            onSaved={onSaved}
            onCancel={() => { setShowModal(false); setEditProject(null) }}
          />
        </Modal>
      )}

      {menuOpen && (
        <div className="fixed inset-0 z-[5]" onClick={() => setMenuOpen(null)} />
      )}
    </div>
  )
}
