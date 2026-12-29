
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function AuthCallback() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [error, setError] = useState('')

  useEffect(() => {
    const processAuthentication = () => {
      try {
        // Read parameters from URL fragment
        const fragment = window.location.hash.substring(1)
        const params = new URLSearchParams(fragment)

        const accessToken = params.get('accessToken')
        const refreshToken = params.get('refreshToken')
        const userId = params.get('userId')
        const name = params.get('name')
        const email = params.get('email')
        const rolesValue = params.get('roles')

        // Check whether backend sent the tokens
        if (!accessToken || !refreshToken) {
          throw new Error(
            'Access token or refresh token was not received.'
          )
        }

        if (!userId || !email) {
          throw new Error(
            'User information was not received.'
          )
        }

        // Convert comma-separated roles into an array
        const roles = rolesValue
          ? rolesValue.split(',').filter(Boolean)
          : []

        if (roles.length === 0) {
          throw new Error('No user role was received.')
        }

        // Save complete authentication information
        const userData = {
          userId: Number(userId),
          name,
          email,
          roles,
          accessToken,
          refreshToken,
          tokenType: 'Bearer'
        }

        login(userData)

        // Remove tokens from browser address bar
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        )

        console.log('Google login successful')
        console.log('User ID:', userData.userId)
        console.log('Email:', userData.email)
        console.log('Roles:', userData.roles)
        console.log(
          'Access token received:',
          Boolean(userData.accessToken)
        )
        console.log(
          'Refresh token received:',
          Boolean(userData.refreshToken)
        )

        // Redirect according to role
        if (roles.includes('ROLE_CUSTOMER')) {
          navigate('/customer', { replace: true })
        } else if (roles.includes('ROLE_AGENT')) {
          navigate('/agent', { replace: true })
        } else if (roles.includes('ROLE_ADMIN')) {
          navigate('/admin', { replace: true })
        } else {
          throw new Error('Your account does not have a supported role.')
        }

      } catch (err) {
        console.error('Authentication callback error:', err)

        setError(
          err.message || 'Google authentication failed.'
        )
      }
    }

    processAuthentication()
  }, [login, navigate])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="bg-white shadow-lg rounded-xl p-8 max-w-md w-full text-center">

          <div className="text-red-500 text-4xl mb-4">
            !
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            Login Failed
          </h2>

          <p className="text-red-600 mt-3">
            {error}
          </p>

          <button
            onClick={() => navigate('/login', { replace: true })}
            className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
          >
            Back to Login
          </button>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">

      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>

      <h2 className="text-xl font-semibold text-slate-800 mt-6">
        Completing your login...
      </h2>

      <p className="text-slate-500 mt-2">
        Please wait while we verify your account.
      </p>

    </div>
  )
}

export default AuthCallback
