/**
 * Unit tests for TransactionTable component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TransactionTable from './TransactionTable'
import { Transaction } from '@/types'
import { beforeEach } from 'node:test'

describe('TransactionTable', () => {
  const mockEdit = vi.fn()
  const mockDelete = vi.fn()

  const sampleTransactions: Transaction[] = [
    {
      id: '1',
      amount: 50.00,
      category: 'groceries',
      note: 'Weekly shopping',
      mood: 'happy',
      created_at: '2024-01-15T10:00:00Z',
    },
    {
      id: '2',
      amount: -25.50,
      category: 'dining',
      note: 'Lunch with friends',
      mood: 'excited',
      created_at: '2024-01-14T12:30:00Z',
    },
    {
      id: '3',
      amount: 100.00,
      category: 'entertainment',
      mood: 'neutral',
      created_at: '2024-01-13T18:00:00Z',
    },
  ]

  beforeEach(() => {
    mockEdit.mockClear()
    mockDelete.mockClear()
  })

  describe('Table rendering', () => {
    it('should render table with transactions', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Check that transactions are displayed (both desktop and mobile views)
      expect(screen.getAllByText('groceries').length).toBeGreaterThan(0)
      expect(screen.getAllByText('dining').length).toBeGreaterThan(0)
      expect(screen.getAllByText('entertainment').length).toBeGreaterThan(0)
    })

    it('should display empty state when no transactions', () => {
      render(
        <TransactionTable
          transactions={[]}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      expect(screen.getByText(/no transactions found/i)).toBeInTheDocument()
    })

    it('should render all required columns in desktop view', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Check column headers exist
      const headers = container.querySelectorAll('thead th')
      const headerTexts = Array.from(headers).map(h => h.textContent?.toLowerCase())

      expect(headerTexts.some(text => text?.includes('date'))).toBe(true)
      expect(headerTexts.some(text => text?.includes('category'))).toBe(true)
      expect(headerTexts.some(text => text?.includes('amount'))).toBe(true)
      expect(headerTexts.some(text => text?.includes('mood'))).toBe(true)
      expect(headerTexts.some(text => text?.includes('note'))).toBe(true)
      expect(headerTexts.some(text => text?.includes('actions'))).toBe(true)
    })
  })

  describe('Responsive layout', () => {
    it('should have desktop table layout', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Desktop table should exist
      const desktopTable = container.querySelector('.hidden.md\\:block table')
      expect(desktopTable).toBeInTheDocument()
    })

    it('should have mobile card layout', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Mobile cards should exist
      const mobileCards = container.querySelector('.md\\:hidden')
      expect(mobileCards).toBeInTheDocument()
    })
  })

  describe('Action buttons', () => {
    it('should trigger onEdit callback when edit button clicked', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Find and click first edit button
      const editButtons = screen.getAllByLabelText(/edit transaction/i)
      fireEvent.click(editButtons[0])

      expect(mockEdit).toHaveBeenCalledTimes(1)
      expect(mockEdit).toHaveBeenCalledWith(sampleTransactions[0])
    })

    it('should trigger onDelete callback when delete button clicked', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Find and click first delete button
      const deleteButtons = screen.getAllByLabelText(/delete transaction/i)
      fireEvent.click(deleteButtons[0])

      expect(mockDelete).toHaveBeenCalledTimes(1)
      expect(mockDelete).toHaveBeenCalledWith('1')
    })

    it('should have edit and delete buttons for each transaction', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      const editButtons = screen.getAllByLabelText(/edit transaction/i)
      const deleteButtons = screen.getAllByLabelText(/delete transaction/i)

      // Should have buttons for each transaction (desktop + mobile)
      expect(editButtons.length).toBeGreaterThanOrEqual(sampleTransactions.length)
      expect(deleteButtons.length).toBeGreaterThanOrEqual(sampleTransactions.length)
    })
  })

  describe('Data formatting', () => {
    it('should format amounts with currency symbol', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      const text = container.textContent || ''
      expect(text).toContain('$50.00')
      expect(text).toContain('$25.50')
      expect(text).toContain('$100.00')
    })

    it('should display mood emojis', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Check for mood titles
      expect(container.querySelector('[title="happy"]')).toBeInTheDocument()
      expect(container.querySelector('[title="excited"]')).toBeInTheDocument()
      expect(container.querySelector('[title="neutral"]')).toBeInTheDocument()
    })

    it('should display notes or placeholder', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Notes appear in both desktop and mobile views
      expect(screen.getAllByText('Weekly shopping').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Lunch with friends').length).toBeGreaterThan(0)
    })

    it('should handle transactions without notes', () => {
      const transactionWithoutNote: Transaction = {
        id: '4',
        amount: 75.00,
        category: 'utilities',
        created_at: '2024-01-12T09:00:00Z',
      }

      const { container } = render(
        <TransactionTable
          transactions={[transactionWithoutNote]}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Should display placeholder for missing note
      const text = container.textContent || ''
      expect(text).toContain('utilities')
    })

    it('should handle negative amounts with red styling', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={mockEdit}
          onDelete={mockDelete}
        />
      )

      // Find elements with red text color class
      const redAmounts = container.querySelectorAll('.text-red-600')
      expect(redAmounts.length).toBeGreaterThan(0)
    })
  })
})
