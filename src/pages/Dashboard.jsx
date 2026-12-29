
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

function Dashboard() {
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', {
        refreshToken: user.refreshToken
      })
    } catch (error) {
      console.error('Logout request failed:', error)
    } finally {
      logout()
      window.location.href = '/'
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold text-slate-900">
          Welcome to SupportAI
        </h1>

        <p className="mt-4 text-slate-600">
          Hello, {user.name}
        </p>

        <p className="mt-2 text-slate-600">
          Email: {user.email}
        </p>

        <p className="mt-2 text-slate-600">
          Role: {user.roles.join(', ')}
        </p>

        <button
          onClick={handleLogout}
          className="mt-8 bg-red-600 hover:bg-red-700 text-white px-5 py-3 rounded-lg"
        >
          Logout
        </button>
      </div>
    </div>
  )
}

export default Dashboard
