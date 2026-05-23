import { useEffect, useState } from 'react'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { formatDate, getInitials, getAvatarColor } from '../utils/helpers'
import { Search, Shield, ShieldOff, UserCheck, UserX, Loader, Users, Crown } from 'lucide-react'

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [updating, setUpdating] = useState(null)

  const fetchUsers = async () => {
    try {
      const params = {}
      if (search) params.search = search
      if (roleFilter) params.role = roleFilter
      const { data } = await api.get('/users', { params })
      setUsers(data.users)
    } catch { toast.error('Failed to load users') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchUsers() }, [search, roleFilter])

  const handleRoleToggle = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'member' : 'admin'
    if (!window.confirm(`Change this user's role to ${newRole}?`)) return
    setUpdating(userId + '-role')
    try {
      const { data } = await api.put(`/users/${userId}/role`, { role: newRole })
      setUsers(u => u.map(usr => usr._id === userId ? data.user : usr))
      toast.success(`Role updated to ${newRole}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role')
    } finally { setUpdating(null) }
  }

  const handleToggleActive = async (userId, isActive) => {
    if (!window.confirm(`${isActive ? 'Deactivate' : 'Activate'} this user?`)) return
    setUpdating(userId + '-active')
    try {
      const { data } = await api.put(`/users/${userId}/toggle-active`)
      setUsers(u => u.map(usr => usr._id === userId ? data.user : usr))
      toast.success(`User ${data.user.isActive ? 'activated' : 'deactivated'}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user')
    } finally { setUpdating(null) }
  }

  const admins = users.filter(u => u.role === 'admin').length
  const members = users.filter(u => u.role === 'member').length
  const active = users.filter(u => u.isActive).length

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="page-title">Team Members</h1>
        <p className="text-ink-400 text-sm mt-0.5">Manage roles and access for all users</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Users', value: users.length, icon: Users, color: 'text-vivid-light bg-vivid/10' },
          { label: 'Admins', value: admins, icon: Crown, color: 'text-amber bg-amber/10' },
          { label: 'Active', value: active, icon: UserCheck, color: 'text-grass bg-grass/10' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card py-4 text-center">
            <div className={`w-9 h-9 ${color} rounded-lg flex items-center justify-center mx-auto mb-2`}>
              <Icon size={16} />
            </div>
            <p className="text-2xl font-bold text-ink-50">{value}</p>
            <p className="text-ink-400 text-xs">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9 py-2"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="input-field py-2 appearance-none cursor-pointer min-w-[130px]"
        >
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="member">Member</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader size={24} className="animate-spin text-vivid" />
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-700">
                <th className="text-left px-5 py-3.5 text-ink-400 text-xs font-medium">User</th>
                <th className="text-left px-4 py-3.5 text-ink-400 text-xs font-medium hidden sm:table-cell">Email</th>
                <th className="text-left px-4 py-3.5 text-ink-400 text-xs font-medium">Role</th>
                <th className="text-left px-4 py-3.5 text-ink-400 text-xs font-medium hidden md:table-cell">Joined</th>
                <th className="text-left px-4 py-3.5 text-ink-400 text-xs font-medium">Status</th>
                <th className="px-4 py-3.5 text-ink-400 text-xs font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-ink-500">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    No users found
                  </td>
                </tr>
              ) : users.map(u => (
                <tr key={u._id} className="border-b border-ink-800 hover:bg-ink-800/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 ${getAvatarColor(u.name)} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <p className="text-ink-100 font-medium leading-none">
                          {u.name}
                          {u._id === currentUser._id && (
                            <span className="text-ink-500 text-xs ml-1.5">(you)</span>
                          )}
                        </p>
                        <p className="text-ink-500 text-xs mt-0.5 sm:hidden">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-ink-400 text-xs hidden sm:table-cell">{u.email}</td>
                  <td className="px-4 py-3.5">
                    <span className={`badge text-xs ${u.role === 'admin' ? 'text-amber bg-amber/10' : 'text-ink-300 bg-ink-700'}`}>
                      {u.role === 'admin' ? <><Crown size={10} /> Admin</> : 'Member'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-ink-500 text-xs hidden md:table-cell">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`badge text-xs ${u.isActive ? 'text-grass bg-grass/10' : 'text-ink-500 bg-ink-700 line-through'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    {u._id !== currentUser._id ? (
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => handleRoleToggle(u._id, u.role)}
                          disabled={updating === u._id + '-role'}
                          title={u.role === 'admin' ? 'Demote to Member' : 'Promote to Admin'}
                          className={`p-1.5 rounded-lg transition-colors text-xs ${u.role === 'admin' ? 'text-amber hover:bg-amber/10' : 'text-ink-400 hover:text-amber hover:bg-amber/10'}`}
                        >
                          {updating === u._id + '-role'
                            ? <Loader size={13} className="animate-spin" />
                            : u.role === 'admin' ? <ShieldOff size={13} /> : <Shield size={13} />
                          }
                        </button>
                        <button
                          onClick={() => handleToggleActive(u._id, u.isActive)}
                          disabled={updating === u._id + '-active'}
                          title={u.isActive ? 'Deactivate user' : 'Activate user'}
                          className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'text-ink-400 hover:text-rose hover:bg-rose/10' : 'text-ink-400 hover:text-grass hover:bg-grass/10'}`}
                        >
                          {updating === u._id + '-active'
                            ? <Loader size={13} className="animate-spin" />
                            : u.isActive ? <UserX size={13} /> : <UserCheck size={13} />
                          }
                        </button>
                      </div>
                    ) : (
                      <span className="text-ink-700 text-xs text-right block pr-1">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
