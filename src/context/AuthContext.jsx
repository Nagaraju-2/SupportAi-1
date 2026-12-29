
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = sessionStorage.getItem('supportai_user')
      return savedUser ? JSON.parse(savedUser) : null
    } catch (error) {
      console.error('Unable to load saved user:', error)
      sessionStorage.removeItem('supportai_user')
      return null
    }
  })

  const login = (userData) => {
    sessionStorage.setItem(
      'supportai_user',
      JSON.stringify(userData)
    )

    setUser(userData)
  }

  const logout = () => {
    sessionStorage.removeItem('supportai_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
