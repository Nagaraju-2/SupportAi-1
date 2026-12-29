import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

function Profile() {
  const { user, login } = useAuth()

  const [profile, setProfile] = useState(null)
  const [name, setName] = useState('')
  const [profilePicture, setProfilePicture] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [imageError, setImageError] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  // Password settings
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        const response = await api.get('/users/me')

        if (!active) return

        const data = response.data

        setProfile(data)
        setName(data.name || '')
        setProfilePicture(data.profilePicture || '')
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            'Unable to load your profile.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!showEditModal) return

    function handleEscape(e) {
      if (e.key === 'Escape' && !saving) {
        setShowEditModal(false)
        setName(profile?.name || '')
        setProfilePicture(profile?.profilePicture || '')
        setImageError(false)
        setError('')
      }
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [showEditModal, saving, profile])

  function openEditModal() {
    setName(profile?.name || '')
    setProfilePicture(profile?.profilePicture || '')
    setImageError(false)
    setError('')
    setSuccess('')
    setShowEditModal(true)
  }

  function closeEditModal() {
    if (saving) return

    setShowEditModal(false)
    setName(profile?.name || '')
    setProfilePicture(profile?.profilePicture || '')
    setImageError(false)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (saving) return

    if (!name.trim()) {
      setError('Name cannot be empty.')
      return
    }

    if (name.trim().length > 100) {
      setError('Name cannot exceed 100 characters.')
      return
    }

    if (profilePicture.length > 500) {
      setError('Profile picture URL cannot exceed 500 characters.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.put('/users/me', {
        name: name.trim(),
        profilePicture: profilePicture.trim()
      })

      const updatedProfile = response.data

      setProfile(updatedProfile)
      setName(updatedProfile.name || '')
      setProfilePicture(updatedProfile.profilePicture || '')
      setImageError(false)

      login({
        ...user,
        ...updatedProfile,
        userId: updatedProfile.id ?? user?.userId,
        roles: updatedProfile.roles ?? user?.roles
      })

      setSuccess('Profile updated successfully.')
      setShowEditModal(false)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  // SET / CHANGE PASSWORD
  async function handlePasswordSubmit(e) {
    e.preventDefault()

    if (passwordSaving) return

    setPasswordError('')
    setPasswordSuccess('')

    if (newPassword.length < 8) {
      setPasswordError('Password must contain at least 8 characters.')
      return
    }

    if (newPassword.length > 72) {
      setPasswordError('Password cannot exceed 72 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.')
      return
    }

    const payload = {
      newPassword
    }

    if (currentPassword.trim()) {
      payload.currentPassword = currentPassword
    }

    setPasswordSaving(true)

    try {
      const response = await api.post('/auth/password', payload)

      setPasswordSuccess(
        response.data?.message || 'Password saved successfully.'
      )

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to save password. Please try again.'
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const roles = Array.isArray(profile?.roles)
    ? profile.roles
    : Array.isArray(user?.roles)
      ? user.roles
      : []

  const dashboardPath = roles.includes('ROLE_ADMIN')
    ? '/admin'
    : roles.includes('ROLE_AGENT')
      ? '/agent'
      : '/customer'

  const displayName = profile?.name || user?.name || 'User'
  const email = profile?.email || user?.email || ''
  const initial = (displayName || 'U').charAt(0).toUpperCase()

  const createdDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      })
    : '-'

  const isActive = profile?.active

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFF] flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-purple-100 border-t-purple-600" />
          <p className="mt-3 text-sm text-slate-500">
            Loading profile...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFF] text-slate-900">

      {/* HEADER */}

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-[76px] max-w-[1500px] items-center justify-between gap-4 px-5 sm:px-8">

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              My Profile
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage your account information
            </p>
          </div>

          <Link
            to={dashboardPath}
            className="rounded-xl border border-purple-200 px-4 py-2.5 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
          >
            ← Dashboard
          </Link>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <main className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-8 lg:py-10">

        {/* PAGE INTRO */}

        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-600">
            ACCOUNT SETTINGS
          </p>

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Personal Profile
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            View and manage your personal information.
          </p>
        </div>

        {/* PROFILE SUMMARY */}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">

            <div className="relative h-20 w-20 shrink-0">

              {profile?.profilePicture && !imageError ? (
                <img
                  src={profile.profilePicture}
                  alt="Profile"
                  onError={() => setImageError(true)}
                  className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-3xl font-bold text-white">
                  {initial}
                </div>
              )}

              <span
                className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-[3px] border-white ${
                  isActive ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />

            </div>

            <div className="min-w-0 flex-1">

              <h3 className="text-xl font-bold text-slate-900">
                {displayName}
              </h3>

              <p className="mt-1 break-all text-sm text-slate-500">
                {email}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">

                {roles.map(role => (
                  <span
                    key={role}
                    className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700"
                  >
                    {role.replace('ROLE_', '')}
                  </span>
                ))}

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {isActive ? 'Active account' : 'Inactive account'}
                </span>

              </div>

            </div>

            <button
              type="button"
              onClick={openEditModal}
              className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
            >
              ✎ Edit Profile
            </button>

          </div>

        </section>

        {/* SUCCESS MESSAGE */}

        {success && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {/* ACCOUNT INFORMATION */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)]">

          {/* PERSONAL INFORMATION */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">

              <h3 className="text-lg font-bold text-slate-900">
                Personal Information
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Your registered personal information.
              </p>

            </div>

            <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-7">

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Full Name
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {displayName}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Email Address
                </p>
                <p className="mt-2 break-all text-sm font-semibold text-slate-800">
                  {email || '-'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Account ID
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {profile?.id ?? user?.userId ?? '-'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Account Created
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {createdDate}
                </p>
              </div>

            </div>

          </section>

          {/* ACCOUNT DETAILS */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-5">

              <h3 className="text-lg font-bold text-slate-900">
                Account Details
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Your account status and permissions.
              </p>

            </div>

            <div className="space-y-5 p-5">

              <div>
                <p className="text-xs font-medium text-slate-400">
                  Account Status
                </p>

                <p className={`mt-2 text-sm font-semibold ${
                  isActive ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {isActive ? 'Active' : 'Inactive'}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-5">

                <p className="text-xs font-medium text-slate-400">
                  Assigned Roles
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  {roles.length > 0 ? (
                    roles.map(role => (
                      <span
                        key={role}
                        className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700"
                      >
                        {role.replace('ROLE_', '')}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">
                      No roles available
                    </span>
                  )}

                </div>

              </div>

            </div>

          </section>

        </div>

        {/* ACCOUNT SECURITY / SET PASSWORD */}

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h3 className="text-lg font-bold text-slate-900">
              Account Security
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Set a password for your Google account or change your existing password.
            </p>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="space-y-5 p-5 sm:p-7"
          >

            {passwordError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {passwordSuccess}
              </div>
            )}

            <div>
              <label
                htmlFor="currentPassword"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Current Password
              </label>

              <input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password if already set"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />

              <p className="mt-1.5 text-xs text-slate-400">
                Required only if you have already set a password.
              </p>
            </div>

            <div>
              <label
                htmlFor="newPassword"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                New Password
              </label>

              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
                placeholder="Enter new password"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />

              <p className="mt-1.5 text-xs text-slate-400">
                Password must contain at least 8 characters.
              </p>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Confirm New Password
              </label>

              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
            </div>

            <div className="border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={passwordSaving}
                className="rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {passwordSaving ? 'Saving Password...' : 'Save Password'}
              </button>
            </div>

          </form>

        </section>

        {/* FOOTER */}

        <footer className="mt-8 border-t border-slate-200 py-5 text-center">
          <p className="text-xs text-slate-400">
            SupportAI · Account Management
          </p>
        </footer>

      </main>

      {/* EDIT PROFILE POPUP */}

      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={e => {
            if (e.target === e.currentTarget && !saving) {
              closeEditModal()
            }
          }}
        >

          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">

              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Edit Profile
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Update your personal information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={saving}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                ×
              </button>

            </div>

            {/* MODAL FORM */}

            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="edit-profile-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="edit-profile-name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  maxLength={100}
                  required
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-profile-email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>

                <input
                  id="edit-profile-email"
                  type="email"
                  value={email}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
                />

                <p className="mt-1.5 text-xs text-slate-400">
                  Email address cannot be changed here.
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-profile-picture"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Profile Picture URL
                </label>

                <input
                  id="edit-profile-picture"
                  type="url"
                  value={profilePicture}
                  onChange={e => {
                    setProfilePicture(e.target.value)
                    setImageError(false)
                  }}
                  maxLength={500}
                  placeholder="https://example.com/profile.jpg"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                />

                {profilePicture.trim() && !imageError && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">

                    <img
                      src={profilePicture}
                      alt="Profile preview"
                      onError={() => setImageError(true)}
                      className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-cover"
                    />

                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Image Preview
                      </p>
                      <p className="text-xs text-slate-500">
                        Profile picture preview
                      </p>
                    </div>

                  </div>
                )}

                {profilePicture.trim() && imageError && (
                  <p className="mt-2 text-xs text-red-600">
                    Unable to load this image. Please check the URL.
                  </p>
                )}
              </div>

              {/* MODAL BUTTONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  )
}

export default Profile