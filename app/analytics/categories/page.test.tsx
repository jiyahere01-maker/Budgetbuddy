import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import CategoryAnalyticsPage from './page'

describe('CategoryAnalyticsPage', () => {
  it('should render the page', () => {
    render(<CategoryAnalyticsPage />)
    expect(screen.getByText('Category Analytics')).toBeInTheDocument()
  })

  it('should display placeholder content', () => {
    render(<CategoryAnalyticsPage />)
    expect(screen.getByText('Coming Soon')).toBeInTheDocument()
    expect(screen.getByText(/Spending breakdown by category will be available here soon/i)).toBeInTheDocument()
  })

  it('should display an emoji icon', () => {
    render(<CategoryAnalyticsPage />)
    expect(screen.getByText('📈')).toBeInTheDocument()
  })
})
