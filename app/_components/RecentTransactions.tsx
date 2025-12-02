'use client'

import { useState, useEffect } from 'react'
import { Transaction } from '@/types'
import { formatAmount, formatDate, emotionToEmoji } from '@/lib/formatters'

type RecentTransactionsProps = {
  refreshTrigger?: number
}

export default function RecentTransactions({ refreshTrigger }: RecentTransactionsProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecentTransactions = async () => {
      setLoading(true)
      setError(null)

      try {
        // Get session token from Supabase
        const { createClientSupabaseClient } = await import('@/lib/supabaseClient')
        const supabase = createClientSupabaseClient()
        const { data: { session } } = await supabase.auth.getSession()
        
        if (!session) {
          throw new Error('Authentication required')
        }

        const response = await fetch('/api/transactions?limit=5', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to load transactions')
        }

        setTransactions(data.data?.transactions || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchRecentTransactions()
  }, [refreshTrigger])

  if (loading) {
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse bg-gray-200 h-20 rounded-lg"></div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
        <div className="text-red-600 text-sm p-4 bg-red-50 rounded-lg" role="alert">
          {error}
        </div>
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
        <div className="text-gray-500 text-center p-8 bg-gray-50 rounded-lg">
          No transactions yet. Add your first transaction above!
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
      <div className="space-y-3">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl" title={transaction.mood || 'No mood'}>
                    {emotionToEmoji(transaction.mood)}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {transaction.category || 'Uncategorized'}
                  </span>
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  {formatDate(transaction.created_at || new Date().toISOString())}
                </div>
                {transaction.note && (
                  <div className="text-sm text-gray-700 mt-2">
                    {transaction.note}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className={`text-lg font-bold ${
                  transaction.amount < 0 ? 'text-red-600' : 'text-gray-900'
                }`}>
                  {formatAmount(transaction.amount)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
