'use client'

import { useState } from 'react'
import { Insight } from '@/types'

type InsightsPanelProps = {
  onGenerated?: () => void
}

export default function InsightsPanel({ onGenerated }: InsightsPanelProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [insight, setInsight] = useState<Insight | null>(null)

  const handleGenerateInsight = async () => {
    setError(null)
    setLoading(true)

    try {
      // Get session token from Supabase
      const { createClientSupabaseClient } = await import('@/lib/supabaseClient')
      const supabase = createClientSupabaseClient()
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        throw new Error('Authentication required')
      }

      // Add timeout for fetch request (15 seconds for insights generation)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000)

      const response = await fetch('/api/insights', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate insight')
      }

      // Set the insight data
      setInsight(data.data)
      
      // Trigger callback
      if (onGenerated) {
        onGenerated()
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
    <div className="space-y-4">
      <button
        onClick={handleGenerateInsight}
        disabled={loading}
        className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {loading ? 'Generating Insight...' : 'Generate Insight'}
      </button>

      {error && (
        <div className="text-red-600 text-sm" role="alert">
          {error}
        </div>
      )}

      {insight && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
          <h3 className="text-lg font-semibold text-gray-900">
            {insight.insight_json.title}
          </h3>
          
          <div className="text-sm text-gray-700">
            <p className="font-medium mb-1">Summary:</p>
            <p>{insight.insight_json.summary}</p>
          </div>

          <div className="text-sm text-gray-700">
            <p className="font-medium mb-1">Nudge:</p>
            <p className="italic">{insight.insight_json.nudge}</p>
          </div>

          {insight.insight_json.changes && insight.insight_json.changes.length > 0 && (
            <div className="text-sm text-gray-700">
              <p className="font-medium mb-2">Recommended Budget Changes:</p>
              <ul className="space-y-1">
                {insight.insight_json.changes.map((change, index) => (
                  <li key={index} className="flex justify-between items-center">
                    <span>{change.category}</span>
                    <span className={change.changePercent < 0 ? 'text-red-600' : 'text-green-600'}>
                      {change.changePercent > 0 ? '+' : ''}{change.changePercent}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {insight.created_at && (
            <div className="text-xs text-gray-500 pt-2 border-t border-gray-200">
              Generated: {new Date(insight.created_at).toLocaleString()}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
