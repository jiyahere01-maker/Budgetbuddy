'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Transaction, TransactionFilters } from '@/types'
import FilterPanel from '@/app/_components/FilterPanel'
import TransactionTable from '@/app/_components/TransactionTable'
import EditTransactionModal from '@/app/_components/EditTransactionModal'
import DeleteConfirmationModal from '@/app/_components/DeleteConfirmationModal'
import { createClientSupabaseClient } from '@/lib/supabaseClient'

type SortOption = {
  sortBy: 'date' | 'amount' | 'category'
  sortOrder: 'asc' | 'desc'
}

export default function AllTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<TransactionFilters>({})
  const [sort, setSort] = useState<SortOption>({ sortBy: 'date', sortOrder: 'desc' })
  const [page, setPage] = useState(1)
  const [limit] = useState(50)
  const fetchingRef = useRef(false)
  const filtersRef = useRef<string>('')
  
  // Modal states
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(null)

  // Fetch transactions with optimized loading
  const fetchTransactions = useCallback(async () => {
    // Prevent duplicate requests
    if (fetchingRef.current) {
      return
    }

    fetchingRef.current = true
    setLoading(true)

    try {
      const supabase = createClientSupabaseClient()
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError) {
        console.error('Session error:', sessionError)
        fetchingRef.current = false
        setLoading(false)
        return
      }

      if (!session) {
        // Redirect to auth page if not authenticated
        window.location.href = '/auth'
        return
      }

      // Build query parameters
      const params = new URLSearchParams()
      params.append('limit', limit.toString())
      params.append('offset', ((page - 1) * limit).toString())
      params.append('sortBy', sort.sortBy)
      params.append('sortOrder', sort.sortOrder)

      if (filters.startDate) {
        params.append('startDate', filters.startDate.toISOString())
      }
      if (filters.endDate) {
        params.append('endDate', filters.endDate.toISOString())
      }
      if (filters.category) {
        params.append('category', filters.category)
      }
      if (filters.minAmount !== undefined) {
        params.append('minAmount', filters.minAmount.toString())
      }
      if (filters.maxAmount !== undefined) {
        params.append('maxAmount', filters.maxAmount.toString())
      }
      if (filters.searchText) {
        params.append('search', filters.searchText)
      }

      const response = await fetch(`/api/transactions?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
        signal: AbortSignal.timeout(10000), // 10 second timeout
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch transactions')
      }

      setTransactions(data.data.transactions)
      setTotal(data.data.total)
    } catch (error) {
      console.error('Error fetching transactions:', error)
      // Only show error if it's not an abort error
      if (error instanceof Error && error.name !== 'AbortError') {
        setTransactions([])
        setTotal(0)
      }
    } finally {
      setLoading(false)
      fetchingRef.current = false
    }
  }, [filters, sort, page, limit])

  // Fetch transactions when dependencies change
  useEffect(() => {
    const filtersString = JSON.stringify(filters)
    const sortString = JSON.stringify(sort)
    const key = `${filtersString}-${sortString}-${page}`
    
    // Only fetch if something actually changed
    if (filtersRef.current !== key) {
      filtersRef.current = key
      fetchTransactions()
    }
  }, [filters, sort, page, fetchTransactions])

  // Reset to page 1 when filters or sort change
  useEffect(() => {
    setPage(1)
  }, [filters, sort])

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: TransactionFilters) => {
    setFilters(newFilters)
  }, [])

  // Handle sort changes
  const handleSortChange = (newSortBy: 'date' | 'amount' | 'category') => {
    setSort((prev) => ({
      sortBy: newSortBy,
      sortOrder: prev.sortBy === newSortBy && prev.sortOrder === 'desc' ? 'asc' : 'desc',
    }))
  }

  // Handle edit action
  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setIsEditModalOpen(true)
  }

  // Handle delete action
  const handleDelete = (id: string) => {
    setDeletingTransactionId(id)
    setIsDeleteModalOpen(true)
  }

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (!deletingTransactionId) return

    const supabase = createClientSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      throw new Error('Authentication required')
    }

    const response = await fetch('/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        id: deletingTransactionId,
        hard: false, // Soft delete by default
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete transaction')
    }

    // Close modal and refresh
    setIsDeleteModalOpen(false)
    setDeletingTransactionId(null)
    await fetchTransactions()
  }

  // Handle modal close
  const handleEditModalClose = () => {
    setIsEditModalOpen(false)
    setEditingTransaction(null)
  }

  const handleDeleteModalClose = () => {
    setIsDeleteModalOpen(false)
    setDeletingTransactionId(null)
  }

  // Handle save after edit
  const handleSaveAfterEdit = async () => {
    await fetchTransactions()
  }

  // Calculate pagination
  const totalPages = Math.ceil(total / limit)
  const hasNextPage = page < totalPages
  const hasPrevPage = page > 1

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">All Transactions</h1>
          <p className="mt-2 text-gray-600">
            View and manage your complete transaction history
          </p>
        </div>

        {/* Filter panel */}
        <div className="mb-6">
          <FilterPanel onFilterChange={handleFilterChange} />
        </div>

        {/* Sort controls */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-sm font-medium text-gray-700">Sort by:</span>
            <button
              onClick={() => handleSortChange('date')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                sort.sortBy === 'date'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Date {sort.sortBy === 'date' && (sort.sortOrder === 'desc' ? '↓' : '↑')}
            </button>
            <button
              onClick={() => handleSortChange('amount')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                sort.sortBy === 'amount'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Amount {sort.sortBy === 'amount' && (sort.sortOrder === 'desc' ? '↓' : '↑')}
            </button>
            <button
              onClick={() => handleSortChange('category')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                sort.sortBy === 'category'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Category {sort.sortBy === 'category' && (sort.sortOrder === 'desc' ? '↓' : '↑')}
            </button>
          </div>
        </div>

        {/* Transaction table */}
        <div className="bg-white rounded-lg shadow">
          {loading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center p-12">
              <p className="text-gray-500 text-lg">No transactions found</p>
              <p className="text-gray-400 text-sm mt-2">
                Try adjusting your filters or add your first transaction
              </p>
            </div>
          ) : (
            <TransactionTable
              transactions={transactions}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
        </div>

        {/* Pagination controls */}
        {!loading && totalPages > 1 && (
          <div className="mt-6 flex justify-center items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!hasPrevPage}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            <div className="flex gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number
                if (totalPages <= 5) {
                  pageNum = i + 1
                } else if (page <= 3) {
                  pageNum = i + 1
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i
                } else {
                  pageNum = page - 2 + i
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-4 py-2 rounded-md text-sm font-medium ${
                      page === pageNum
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={!hasNextPage}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}

        {/* Result count */}
        {!loading && transactions.length > 0 && (
          <div className="mt-4 text-center text-sm text-gray-600">
            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} transactions
          </div>
        )}
      </div>

      {/* Modals */}
      <EditTransactionModal
        transaction={editingTransaction}
        isOpen={isEditModalOpen}
        onClose={handleEditModalClose}
        onSave={handleSaveAfterEdit}
      />

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteModalClose}
      />
    </div>
  )
}
