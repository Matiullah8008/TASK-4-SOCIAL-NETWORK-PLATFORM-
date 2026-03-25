import './globals.css'
import { getServerSession } from 'next-auth'
import AuthProvider from './components/AuthProvider'
import AppShell from './components/AppShell'

export const metadata = {
  title: 'SocialHub – Connect with the World',
  description: 'A premium real-time social networking platform. Share posts, connect with friends, and stay updated.',
}

export default async function RootLayout({ children }) {
  const session = await getServerSession()

  return (
    <html lang="en">
      <body>
        <AuthProvider session={session}>
          <AppShell>
            {children}
          </AppShell>
        </AuthProvider>
      </body>
    </html>
  )
}
