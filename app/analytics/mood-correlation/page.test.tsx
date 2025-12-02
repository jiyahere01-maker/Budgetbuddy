import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MoodCorrelationPage from './page'

describe('MoodCorrelationPage', () => {
  it('should render the page', () => {
    render(<MoodCorrelationPage />)
    expect(screen.getByText('Mood-Spending Correlation')).toBeInTheDocument()
  })

  it('should display placeholder content', () => {
    render(<MoodCorrelationPage />)
    expect(screen.getByText('Coming Soon')).toBeInTheDocument()
    expect(screen.getByText(/Insights into how your emotions affect spending will be available here soon/i)).toBeInTheDocument()
  })

  it('should display emoji icons', () => {
    render(<MoodCorrelationPage />)
    expect(screen.getByText('🧠💰')).toBeInTheDocument()
  })
})
