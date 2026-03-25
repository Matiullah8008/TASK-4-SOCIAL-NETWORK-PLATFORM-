'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { io } from 'socket.io-client'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const { data: session } = useSession()
  const socketRef = useRef(null)
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = io(window.location.origin, {
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
      })
      setSocket(socketRef.current)
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (socket && session?.user?.id) {
      socket.emit('join', session.user.id)
    }
  }, [socket, session])

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  return useContext(SocketContext)
}
