import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DashboardPage from './page'

describe('DashboardPage', () => {
  it('renders the dashboard with title', () => {
    render(<DashboardPage />)
    
    expect(screen.getByText('BudgetBuddy Dashboard')).toBeInTheDocument()
  })

  it('renders all three main sections', () => {
    render(<DashboardPage />)
    
    // Check for section headings using role
    expect(screen.getByRole('heading', { name: 'Log Your Mood' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Add Transaction' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'AI Insights' })).toBeInTheDocument()
  })

  it('renders MoodCard component', () => {
    render(<DashboardPage />)
    
    // MoodCard should have a textarea with placeholder
    expect(screen.getByPlaceholderText('Describe your current mood...')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /log mood/i })).toBeInTheDocument()
  })

  it('renders TransactionForm component', () => {
    render(<DashboardPage />)
    
    // TransactionForm should have amount input and category select
    expect(screen.getByLabelText(/amount/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add transaction/i })).toBeInTheDocument()
  })

  it('renders InsightsPanel component', () => {
    render(<DashboardPage />)
    
    // InsightsPanel should have a generate button
    expect(screen.getByRole('button', { name: /generate insight/i })).toBeInTheDocument()
  })

  it('has responsive grid layout classes', () => {
    const { container } = render(<DashboardPage />)
    
    // Check for responsive grid classes
    const gridElement = container.querySelector('.grid')
    expect(gridElement).toBeInTheDocument()
    expect(gridElement).toHaveClass('grid-cols-1')
    expect(gridElement).toHaveClass('md:grid-cols-2')
  })
})
