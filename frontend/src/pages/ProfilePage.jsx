import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { formatDate, getInitials, getAvatarColor } from '../utils/helpers'
import { User, Mail, Shield, Calendar, Edit2, Loader, Check, X } from 'lucide-react'

export default function ProfilePage() {
  const { user, updateUser, isAdmin } = useAuth()
  const [editingName, setEditingName] = useState(false)
  const [editingPassword, setEditingPassword] = useState(false)
  const [name, setName] = useState(user?.name || '')
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const handleSaveName = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setErrors({ name: 'Name must be at least 2 characters' })
      return
    }
    setLoading(true)
    try {
      const { data } = await api.put('/auth/profile', { name: name.trim() })
      updateUser(data.user)
      toast.success('Name updated successfully')
      setEditingName(false)
      setErrors({})
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update name')
    } finally { setLoading(false) }
  }

  const handleSavePassword = async () => {
    const e = {}
    if (!passwords.new) e.newPw = 'New password is required'
    else if (passwords.new.length < 6) e.newPw = 'Password must be at least 6 characters'
    if (passwords.new !== passwords.confirm) e.confirmPw = 'Passwords do not match'
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true)
    try {
      await api.put('/auth/profile', { password: passwords.new })
      toast.success('Password updated successfully')
      setEditingPassword(false)
      setPasswords({ current: '', new: '', confirm: '' })
      setErrors({})
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password')
    } finally { setLoading(false) }
  }

  const cancelEditing = () => {
    setEditingName(false)
    setEditingPassword(false)
    setName(user?.name || '')
    setPasswords({ current: '', new: '', confirm: '' })
    setErrors({})
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="page-title mb-6">Profile</h1>

      <div className="card mb-5">
        <div className="flex items-center gap-4 mb-5 pb-5 border-b border-ink-700">
          <div className={`w-16 h-16 ${getAvatarColor(user?.name)} rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0`}>
            {getInitials(user?.name)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-ink-50">{user?.name}</h2>
            <p className="text-ink-400 text-sm">{user?.email}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`badge text-xs ${isAdmin ? 'text-amber bg-amber/10' : 'text-vivid-light bg-vivid/10'}`}>
                <Shield size={10} /> {isAdmin ? 'Admin' : 'Member'}
              </span>
              <span className="badge text-xs text-grass bg-grass/10">Active</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="label mb-0 flex items-center gap-1.5"><User size={13} /> Full Name</label>
              {!editingName && (
                <button onClick={() => setEditingName(true)} className="btn-ghost py-1 text-xs flex items-center gap-1">
                  <Edit2 size={12} /> Edit
                </button>
              )}
            </div>
            {editingName ? (
              <div className="flex gap-2">
                <div className="flex-1">
                  <input
                    type="text"
                    value={name}
                    onChange={e => { setName(e.target.value); setErrors(er => ({ ...er, name: '' })) }}
                    className={`input-field ${errors.name ? 'border-rose' : ''}`}
                    autoFocus
                  />
                  {errors.name && <p className="text-rose text-xs mt-1">{errors.name}</p>}
                </div>
                <button onClick={handleSaveName} disabled={loading} className="btn-primary px-3 flex items-center gap-1">
                  {loading ? <Loader size={14} className="animate-spin" /> : <Check size={14} />}
                </button>
                <button onClick={cancelEditing} className="btn-secondary px-3"><X size={14} /></button>
              </div>
            ) : (
              <p className="text-ink-200 bg-ink-800 px-3 py-2.5 rounded-lg">{user?.name}</p>
            )}
          </div>

          <div>
            <label className="label flex items-center gap-1.5"><Mail size={13} /> Email Address</label>
            <p className="text-ink-400 bg-ink-800/50 px-3 py-2.5 rounded-lg text-sm">{user?.email}
              <span className="text-ink-600 text-xs ml-2">(cannot be changed)</span>
            </p>
          </div>

          <div>
            <label className="label flex items-center gap-1.5"><Calendar size={13} /> Member Since</label>
            <p className="text-ink-400 bg-ink-800/50 px-3 py-2.5 rounded-lg text-sm">{formatDate(user?.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Security</h3>
          {!editingPassword && (
            <button onClick={() => setEditingPassword(true)} className="btn-ghost py-1 text-xs flex items-center gap-1">
              <Edit2 size={12} /> Change Password
            </button>
          )}
        </div>

        {editingPassword ? (
          <div className="space-y-3">
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={passwords.new}
                onChange={e => { setPasswords(p => ({ ...p, new: e.target.value })); setErrors(er => ({ ...er, newPw: '' })) }}
                className={`input-field ${errors.newPw ? 'border-rose' : ''}`}
                autoFocus
              />
              {errors.newPw && <p className="text-rose text-xs mt-1">{errors.newPw}</p>}
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                placeholder="Repeat new password"
                value={passwords.confirm}
                onChange={e => { setPasswords(p => ({ ...p, confirm: e.target.value })); setErrors(er => ({ ...er, confirmPw: '' })) }}
                className={`input-field ${errors.confirmPw ? 'border-rose' : ''}`}
              />
              {errors.confirmPw && <p className="text-rose text-xs mt-1">{errors.confirmPw}</p>}
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={cancelEditing} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSavePassword} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {loading ? <Loader size={14} className="animate-spin" /> : null}
                Update Password
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 bg-ink-800/50 rounded-lg p-3">
            <div className="w-8 h-8 bg-ink-700 rounded-lg flex items-center justify-center">
              <Shield size={15} className="text-ink-400" />
            </div>
            <div>
              <p className="text-ink-300 text-sm font-medium">Password</p>
              <p className="text-ink-500 text-xs">Last updated: unknown</p>
            </div>
            <div className="ml-auto">
              <span className="badge text-grass bg-grass/10 text-xs">Protected</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
