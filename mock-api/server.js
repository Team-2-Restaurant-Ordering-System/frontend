// Test API for development only. Data is kept in memory and resets on restart.
import { createServer } from 'node:http'
import { isStrongPassword } from '../src/services/passwordRule.js'

export function createMockApi() {
  const users = [{ email: 'admin@test.com', password: 'password123' }]
  const find = (email) => users.find((u) => u.email === email)

  const routes = {
    '/api/auth/login': ({ email, password }) =>
      find(email)?.password === password && password
        ? [200, { token: 'mock-token', user: { email } }]
        : [401, { message: 'Wrong email or password' }],
    '/api/auth/register': ({ email, name, role, password }) => {
      if (!email || !name || !role) return [400, { message: 'Please fill in all fields' }]
      if (find(email)) return [409, { message: 'Email is already registered' }]
      if (!isStrongPassword(password)) return [400, { message: 'Password is too weak' }]
      users.push({ email, name, role, password })
      return [201, { message: 'Account created' }]
    },
    // Test only: a real backend must verify an emailed reset link first.
    '/api/auth/reset-password': ({ email, password }) => {
      const user = find(email)
      if (!user) return [404, { message: 'Email not found' }]
      if (!isStrongPassword(password)) return [400, { message: 'Password is too weak' }]
      user.password = password
      return [200, { message: 'Password updated' }]
    },
  }

  return createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (req.method === 'OPTIONS') return res.writeHead(204).end()

    let raw = ''
    req.on('data', (chunk) => (raw += chunk))
    req.on('end', () => {
      let status = 404
      let data = { message: 'Not found' }
      const handler = req.method === 'POST' && routes[req.url]
      if (handler) {
        try {
          ;[status, data] = handler(JSON.parse(raw))
        } catch {
          ;[status, data] = [400, { message: 'Invalid JSON' }]
        }
      }
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
    })
  })
}

// Runs the test API inside "npm run dev", on the same port as the website.
export function mockApiPlugin() {
  return {
    name: 'mock-api',
    configureServer(server) {
      const api = createMockApi()
      server.middlewares.use((req, res, next) => {
        if (req.url.startsWith('/api/')) api.emit('request', req, res)
        else next()
      })
    },
  }
}
