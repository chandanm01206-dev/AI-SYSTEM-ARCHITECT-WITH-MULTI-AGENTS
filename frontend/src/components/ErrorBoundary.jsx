import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
          <div className="text-5xl">⚠️</div>
          <div className="text-center">
            <p className="text-red-400 font-semibold text-sm mb-1">Graph rendering error</p>
            <p className="text-slate-500 text-xs max-w-xs">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="btn-secondary text-xs px-4 py-2"
          >
            🔄 Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
