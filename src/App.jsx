
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'

import Profile from './pages/Profile'
import Login from './pages/Login'
import AuthCallback from './pages/AuthCallback'

import CustomerDashboard from './pages/CustomerDashboard'
import TicketDetails from './pages/TicketDetails'

import AgentDashboard from './pages/AgentDashboard'
import AgentTicketDetails from './pages/AgentTicketDetails'

import AdminDashboard from './pages/AdminDashboard'
import AdminAssignments from './pages/AdminAssignments'

import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Default Route */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* Authentication Routes */}
          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/auth/callback"
            element={<AuthCallback />}
          />

          {/* Customer Routes */}
          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/customer/tickets/:ticketId"
            element={
              <ProtectedRoute allowedRoles={['ROLE_CUSTOMER']}>
                <TicketDetails />
              </ProtectedRoute>
            }
          />

          {/* Agent Routes */}
          <Route
            path="/agent"
            element={
              <ProtectedRoute allowedRoles={['ROLE_AGENT']}>
                <AgentDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent/tickets/:ticketId"
            element={
              <ProtectedRoute allowedRoles={['ROLE_AGENT']}>
                <AgentTicketDetails />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/assignments"
            element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <AdminAssignments />
              </ProtectedRoute>
            }
          />

          {/* Profile Route */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'ROLE_CUSTOMER',
                  'ROLE_AGENT',
                  'ROLE_ADMIN'
                ]}
              >
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Invalid Route */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
