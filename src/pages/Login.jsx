
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGoogleLogin = () => {
    setGoogleLoading(true)
    window.location.href =
      'http://localhost:8080/oauth2/authorization/google'
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)

      const response = await api.post('/auth/login', {
        email: email.trim(),
        password
      })

      const data = response.data
      const roles = Array.isArray(data.roles) ? data.roles : []

      const userData = {
        ...data,
        email: data.email || email.trim(),
        roles,
        userId: data.userId ?? data.id,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken
      }

      if (!userData.accessToken || !userData.refreshToken) {
        throw new Error('Authentication tokens were not received.')
      }

      const destination = roles.includes('ROLE_ADMIN')
        ? '/admin'
        : roles.includes('ROLE_AGENT')
          ? '/agent'
          : roles.includes('ROLE_CUSTOMER')
            ? '/customer'
            : null

      if (!destination) {
        setError('Your account does not have a supported role.')
        return
      }

      login(userData)
      navigate(destination, { replace: true })

    } catch (err) {
      console.error('Login error:', err)

      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Unable to sign in. Please check your credentials.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* LEFT BRAND SECTION */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#10172A] text-white p-14 flex-col justify-between">

        {/* Background decorations */}
        <div className="absolute -top-32 -right-24 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute bottom-0 -left-20 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center text-xl font-bold shadow-lg shadow-indigo-500/30">
              S
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                SupportAI
              </h1>
              <p className="text-xs text-slate-400 tracking-wider">
                CUSTOMER SUPPORT PLATFORM
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 text-indigo-200 text-sm mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Smarter support starts here
          </div>

          <h2 className="text-5xl xl:text-6xl font-bold leading-tight tracking-tight">
            Great support.
            <br />
            <span className="text-indigo-400">
              Better experiences.
            </span>
          </h2>

          <p className="text-slate-400 text-lg leading-relaxed mt-7 max-w-lg">
            Bring your support team together. Manage tickets,
            resolve customer issues, and deliver exceptional
            experiences from one simple platform.
          </p>

          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-4 mt-12">

            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm">
              <div className="text-2xl mb-3">🎫</div>
              <h3 className="font-semibold text-white">
                Ticket Management
              </h3>
              <p className="text-sm text-slate-400 mt-2">
                Organize and track every support request.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm">
              <div className="text-2xl mb-3">⚡</div>
              <h3 className="font-semibold text-white">
                Faster Resolution
              </h3>
              <p className="text-sm text-slate-400 mt-2">
                Help teams resolve issues efficiently.
              </p>
            </div>

          </div>
        </div>

        <div className="relative z-10 flex justify-between items-center text-sm text-slate-500">
          <span>© 2026 SupportAI. All rights reserved.</span>
          <span>Built for better support.</span>
        </div>

      </div>

      {/* RIGHT LOGIN SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-5 py-10 sm:px-10">

        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-12 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold">
              S
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              SupportAI
            </h1>
          </div>

          {/* Heading */}
          <div className="mb-9">
            <p className="text-sm font-semibold text-indigo-600 mb-3 tracking-wide uppercase">
              Welcome back
            </p>

            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Sign in to your account
            </h2>

            <p className="text-slate-500 mt-3 leading-relaxed">
              Enter your credentials to access your SupportAI workspace.
            </p>
          </div>

          {/* Login form */}
          <form onSubmit={handleLogin} className="space-y-5">

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="username"
                required
                className="w-full h-13 px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full h-13 px-4 pr-20 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
                <span className="font-bold">!</span>
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Sign in button */}
            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full h-13 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold shadow-lg shadow-indigo-600/20 transition-all"
            >
              {loading ? 'Signing in...' : 'Sign in to SupportAI'}
            </button>

          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-7">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Or continue with
            </span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Google login */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || loading}
            className="w-full h-13 py-3.5 flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-semibold transition"
          >
            {googleLoading ? (
              'Redirecting to Google...'
            ) : (
              <>
                <svg
                  viewBox="0 0 48 48"
                  className="w-5 h-5"
                  aria-hidden="true"
                >
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.43 38.05 46.98 31.85 46.98 24.55z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          {/* Footer */}
          <div className="mt-9 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{' '}
              <span className="font-semibold text-indigo-600">
                Contact your administrator
              </span>
            </p>

            <p className="text-xs text-slate-400 mt-7">
              Secure access for Customer, Agent and Admin accounts.
            </p>
          </div>

        </div>
      </div>

    </div>
  )
}

export default Login
