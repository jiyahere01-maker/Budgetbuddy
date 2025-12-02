import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MonthlyAnalyticsPage from './page'

describe('MonthlyAnalyticsPage', () => {
  it('should render the page', () => {
    render(<MonthlyAnalyticsPage />)
    expect(screen.getByText('Monthly Analytics')).toBeInTheDocument()
  })

  it('should display placeholder content', () => {
    render(<MonthlyAnalyticsPage />)
    expect(screen.getByText('Coming Soon')).toBeInTheDocument()
    expect(screen.getByText(/Monthly spending trends and patterns will be available here soon/i)).toBeInTheDocument()
  })

  it('should display an emoji icon', () => {
    render(<MonthlyAnalyticsPage />)
    expect(screen.getByText('📊')).toBeInTheDocument()
  })
})
