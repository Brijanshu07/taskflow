import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Zap, ArrowRight, Loader } from 'lucide-react'

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    else if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'
    if (!form.email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'Password must be at least 6 characters'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const data = await signup(form.name.trim(), form.email, form.password)
      toast.success(`Account created! ${data.user.role === 'admin' ? 'You are the Admin.' : 'Welcome aboard.'}`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(er => ({ ...er, [field]: '' }))
  }

  return (
    <div className="min-h-screen bg-ink-950 flex">
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 bg-ink-900 border-r border-ink-700 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="absolute border border-vivid rounded-full"
              style={{ width: `${(i + 1) * 15}%`, height: `${(i + 1) * 15}%`, top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }} />
          ))}
        </div>
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-vivid rounded-xl flex items-center justify-center">
            <Zap size={20} className="text-white" fill="white" />
          </div>
          <span className="text-xl font-bold text-ink-50 tracking-tight">TaskFlow</span>
        </div>
        <div className="relative space-y-4">
          <h1 className="text-4xl font-bold text-ink-50 leading-tight">
            Your team's work,<br />
            <span className="text-gradient">finally organized.</span>
          </h1>
          <p className="text-ink-400 text-lg max-w-sm">
            The first person to sign up becomes Admin and can invite the whole team.
          </p>
          <div className="glass rounded-xl p-4 max-w-sm space-y-2">
            {['Create projects & assign tasks', 'Track progress with live dashboards', 'Admin & Member role permissions'].map(f => (
              <div key={f} className="flex items-center gap-2 text-sm text-ink-300">
                <div className="w-4 h-4 rounded-full bg-grass/20 flex items-center justify-center flex-shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-grass" />
                </div>
                {f}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-ink-600 text-xs">© 2024 TaskFlow. All rights reserved.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm space-y-7 animate-fade-in">
          <div className="lg:hidden flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-vivid rounded-lg flex items-center justify-center">
              <Zap size={16} className="text-white" fill="white" />
            </div>
            <span className="font-bold text-ink-50 tracking-tight">TaskFlow</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink-50">Create account</h2>
            <p className="text-ink-400 mt-1 text-sm">Get started with TaskFlow for free</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input
                type="text"
                placeholder="Alex Johnson"
                value={form.name}
                onChange={set('name')}
                className={`input-field ${errors.name ? 'border-rose focus:border-rose focus:ring-rose/30' : ''}`}
              />
              {errors.name && <p className="text-rose text-xs mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={set('email')}
                className={`input-field ${errors.email ? 'border-rose focus:border-rose focus:ring-rose/30' : ''}`}
              />
              {errors.email && <p className="text-rose text-xs mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={set('password')}
                  className={`input-field pr-10 ${errors.password ? 'border-rose focus:border-rose focus:ring-rose/30' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-rose text-xs mt-1">{errors.password}</p>}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
            >
              {loading ? <Loader size={16} className="animate-spin" /> : <>Create account <ArrowRight size={16} /></>}
            </button>
          </form>
          <p className="text-center text-sm text-ink-400">
            Already have an account?{' '}
            <Link to="/login" className="text-vivid-light hover:text-vivid font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
