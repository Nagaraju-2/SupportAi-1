
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const savedUser = sessionStorage.getItem('supportai_user')

  if (savedUser) {
    const user = JSON.parse(savedUser)

    if (user.accessToken) {
      config.headers.Authorization =
        `Bearer ${user.accessToken}`
    }
  }

  return config
})

export default api
