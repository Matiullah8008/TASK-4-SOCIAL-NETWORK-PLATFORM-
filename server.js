const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')

const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev })
const handle = app.getRequestHandler()

const PORT = process.env.PORT || 3000

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  })

  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  })

  // Make io accessible to Next.js API routes
  global.io = io

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)

    socket.on('join', (userId) => {
      socket.join(`user_${userId}`)
      console.log(`User ${userId} joined room user_${userId}`)
    })

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id)
    })
  })

  httpServer.listen(PORT, (err) => {
    if (err) throw err
    console.log(`\n🚀 Social Network running at http://localhost:${PORT}`)
    console.log(`   Real-time WebSockets enabled via Socket.IO\n`)
  })
})
