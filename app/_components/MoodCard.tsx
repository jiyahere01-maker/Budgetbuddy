'use client'

import { useState } from 'react'

type MoodCardProps = {
  onSaved?: () => void
}

export default function MoodCard({ onSaved }: MoodCardProps) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!text.trim()) {
      setError('Please enter your mood')
      return
    }

    setLoading(true)

    try {
      // Get session token from Supabase
      const { createClientSupabaseClient } = await import('@/lib/supabaseClient')
      const supabase = createClientSupabaseClient()
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        throw new Error('Authentication required')
      }

      // Add timeout for fetch request (10 seconds total, allowing for AI processing)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)

      const response = await fetch('/api/mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ text: text.trim() }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save mood')
      }

      // Clear input on success
      setText('')
      
      // Trigger callback
      if (onSaved) {
        onSaved()
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Please try again.')
      } else {
        setError(err instanceof Error ? err.message : 'An error occurred')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="mood-text" className="block text-sm font-medium mb-1">
          How are you feeling?
        </label>
        <textarea
          id="mood-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Describe your current mood..."
          disabled={loading}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          required
        />
      </div>

      {error && (
        <div className="text-red-600 text-sm" role="alert">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {loading ? 'Saving...' : 'Log Mood'}
      </button>
    </form>
  )
}
