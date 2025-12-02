import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Home from './page'

describe('Home Landing Page', () => {
  it('renders the page correctly with main heading', () => {
    render(<Home />)
    
    expect(screen.getByRole('heading', { name: 'Welcome to BudgetBuddy' })).toBeInTheDocument()
  })

  it('renders the main description text', () => {
    render(<Home />)
    
    expect(screen.getByText(/emotion-aware AI-powered personal finance companion/i)).toBeInTheDocument()
  })

  it('renders all three feature cards', () => {
    render(<Home />)
    
    // Check for feature headings
    expect(screen.getByRole('heading', { name: 'Track Your Mood' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Smart Spending' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'AI Insights' })).toBeInTheDocument()
  })

  it('renders navigation link to dashboard', () => {
    render(<Home />)
    
    const dashboardLink = screen.getByRole('link', { name: /go to dashboard/i })
    expect(dashboardLink).toBeInTheDocument()
    expect(dashboardLink).toHaveAttribute('href', '/dashboard')
  })

  it('has mobile-first responsive design classes', () => {
    const { container } = render(<Home />)
    
    // Check for responsive padding classes on main element
    const mainElement = container.querySelector('main')
    expect(mainElement).toHaveClass('p-4')
    expect(mainElement).toHaveClass('md:p-8')
    expect(mainElement).toHaveClass('lg:p-24')
  })

  it('has responsive grid layout for features', () => {
    const { container } = render(<Home />)
    
    // Check for responsive grid classes
    const gridElement = container.querySelector('.grid')
    expect(gridElement).toBeInTheDocument()
    expect(gridElement).toHaveClass('grid-cols-1')
    expect(gridElement).toHaveClass('md:grid-cols-3')
  })

  it('renders feature descriptions', () => {
    render(<Home />)
    
    expect(screen.getByText(/log your emotional state/i)).toBeInTheDocument()
    expect(screen.getByText(/track transactions with emotional context/i)).toBeInTheDocument()
    expect(screen.getByText(/personalized guidance and adaptive budget/i)).toBeInTheDocument()
  })

  it('renders additional info text', () => {
    render(<Home />)
    
    expect(screen.getByText(/understand your emotional triggers/i)).toBeInTheDocument()
  })
})
