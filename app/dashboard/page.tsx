'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import MoodCard from '@/app/_components/MoodCard'
import TransactionForm from '@/app/_components/TransactionForm'
import { signOut, getCurrentUser } from '@/lib/supabaseClient'

// Lazy load heavy components for better performance
const InsightsPanel = dynamic(() => import('@/app/_components/InsightsPanel'), {
  loading: () => <div className="animate-pulse bg-gray-100 h-32 rounded"></div>,
  ssr: false
})

const RecentTransactions = dynamic(() => import('@/app/_components/RecentTransactions'), {
  loading: () => <div className="animate-pulse bg-gray-100 h-64 rounded"></div>,
  ssr: false
})

export default function DashboardPage() {
  const router = useRouter()
  const [refreshKey, setRefreshKey] = useState(0)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Get current user info
    getCurrentUser()
      .then(({ user, error }) => {
        if (error) {
          console.error('Failed to get current user:', error)
          setError('Failed to load user information')
          return
        }
        if (user) {
          setUserEmail(user.email || null)
        }
      })
      .catch((err) => {
        console.error('Unexpected error getting user:', err)
        setError('An unexpected error occurred')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const handleDataRefresh = () => {
    setRefreshKey(prev => prev + 1)
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    setError(null)
    
    try {
      const { error } = await signOut()
      
      if (!error) {
        router.push('/')
      } else {
        setError('Failed to log out. Please try again.')
        setLoggingOut(false)
      }
    } catch (err) {
      console.error('Logout error:', err)
      setError('An unexpected error occurred during logout')
      setLoggingOut(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header with logout */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              BudgetBuddy Dashboard
            </h1>
            {userEmail && (
              <p className="text-sm text-gray-600 mt-1">
                Logged in as {userEmail}
              </p>
            )}
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium px-6 py-2 rounded-lg transition-colors duration-200 disabled:bg-gray-100 disabled:cursor-not-allowed"
          >
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </div>

        {/* Responsive grid: 1 column on mobile, 2 columns on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mood Card */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Log Your Mood
            </h2>
            <MoodCard onSaved={handleDataRefresh} />
          </div>

          {/* Transaction Form */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Add Transaction
            </h2>
            <TransactionForm onSaved={handleDataRefresh} />
          </div>

          {/* Recent Transactions - spans full width on desktop */}
          <div className="bg-white rounded-lg shadow-md p-6 md:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Recent Transactions
              </h2>
              <a
                href="/transactions"
                className="text-blue-600 hover:text-blue-800 font-medium text-sm transition-colors duration-200"
              >
                View All Transactions →
              </a>
            </div>
            <RecentTransactions refreshTrigger={refreshKey} />
          </div>

          {/* Insights Panel - spans full width on desktop */}
          <div className="bg-white rounded-lg shadow-md p-6 md:col-span-2">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              AI Insights
            </h2>
            <InsightsPanel onGenerated={handleDataRefresh} />
          </div>
        </div>
      </div>
    </main>
  )
}
