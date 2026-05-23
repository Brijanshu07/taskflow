import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users,
  LogOut, User, Menu, X, ChevronRight, Zap
} from 'lucide-react'
import { getInitials, getAvatarColor } from '../../utils/helpers'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/tasks', icon: CheckSquare, label: 'My Tasks' },
]

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-ink-700">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-vivid rounded-lg flex items-center justify-center">
            <Zap size={16} className="text-white" fill="white" />
          </div>
          <span className="font-bold text-ink-50 text-lg tracking-tight">TaskFlow</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-ink-500 text-xs font-medium uppercase tracking-widest px-3 mb-3">Navigation</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-vivid/15 text-vivid-light border border-vivid/20'
                  : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={17} className={isActive ? 'text-vivid-light' : 'text-ink-400 group-hover:text-ink-200'} />
                {label}
                {isActive && <ChevronRight size={14} className="ml-auto text-vivid/60" />}
              </>
            )}
          </NavLink>
        ))}

        {isAdmin && (
          <>
            <p className="text-ink-500 text-xs font-medium uppercase tracking-widest px-3 mt-5 mb-3">Admin</p>
            <NavLink
              to="/users"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                  isActive
                    ? 'bg-vivid/15 text-vivid-light border border-vivid/20'
                    : 'text-ink-300 hover:bg-ink-800 hover:text-ink-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Users size={17} className={isActive ? 'text-vivid-light' : 'text-ink-400 group-hover:text-ink-200'} />
                  Team Members
                  {isActive && <ChevronRight size={14} className="ml-auto text-vivid/60" />}
                </>
              )}
            </NavLink>
          </>
        )}
      </nav>

      <div className="border-t border-ink-700 p-3">
        <NavLink
          to="/profile"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 mb-1 ${
              isActive ? 'bg-ink-800' : 'hover:bg-ink-800'
            }`
          }
        >
          <div className={`w-8 h-8 ${getAvatarColor(user?.name)} rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
            {getInitials(user?.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-ink-100 text-sm font-medium truncate">{user?.name}</p>
            <p className="text-ink-400 text-xs truncate">{user?.role === 'admin' ? '⚡ Admin' : 'Member'}</p>
          </div>
          <User size={14} className="text-ink-500 flex-shrink-0" />
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-ink-400 hover:text-rose hover:bg-rose/10 transition-all duration-150"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-ink-950 overflow-hidden">
      <aside className="hidden lg:flex flex-col w-60 bg-ink-900 border-r border-ink-700 flex-shrink-0">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-ink-900 border-r border-ink-700 flex flex-col animate-slide-in-right">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 text-ink-400 hover:text-ink-100"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="lg:hidden flex items-center gap-3 px-4 h-14 bg-ink-900 border-b border-ink-700 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="text-ink-300 hover:text-ink-100">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-vivid rounded flex items-center justify-center">
              <Zap size={12} className="text-white" fill="white" />
            </div>
            <span className="font-bold text-ink-50 tracking-tight">TaskFlow</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
