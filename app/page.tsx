import Link from 'next/link'

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-8 lg:p-24 bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-4xl mx-auto text-center">
        {/* Hero Section */}
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
          Welcome to BudgetBuddy
        </h1>
        
        <p className="text-lg md:text-xl text-gray-700 mb-8 max-w-2xl mx-auto">
          Your emotion-aware AI-powered personal finance companion that helps you understand 
          and manage spending through emotional intelligence.
        </p>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 text-left">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-3xl mb-3">😊</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Track Your Mood
            </h3>
            <p className="text-gray-600 text-sm">
              Log your emotional state and let AI understand how you're feeling
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-3xl mb-3">💰</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Smart Spending
            </h3>
            <p className="text-gray-600 text-sm">
              Track transactions with emotional context to detect impulse purchases
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-3xl mb-3">🤖</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              AI Insights
            </h3>
            <p className="text-gray-600 text-sm">
              Get personalized guidance and adaptive budget recommendations
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link 
            href="/auth"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-lg text-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
          >
            Get Started
          </Link>
          <Link 
            href="/dashboard"
            className="inline-block bg-white hover:bg-gray-50 text-blue-600 font-semibold px-8 py-4 rounded-lg text-lg transition-colors duration-200 shadow-md hover:shadow-lg border-2 border-blue-600"
          >
            Go to Dashboard
          </Link>
        </div>

        {/* Additional Info */}
        <p className="mt-8 text-sm text-gray-500">
          Understand your emotional triggers • Prevent impulse spending • Build healthier financial habits
        </p>
      </div>
    </main>
  )
}
