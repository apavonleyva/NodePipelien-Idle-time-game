import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  label?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.label ?? 'unknown'}]`, error, info)
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] p-8 rounded-xl border border-red-800 bg-red-950/30 text-center">
        <div className="text-3xl mb-3">⚠️</div>
        <h2 className="text-base font-semibold text-red-300 mb-1">Something went wrong</h2>
        <p className="text-xs text-surface-400 mb-4 max-w-sm">
          {this.state.error?.message ?? 'An unexpected error occurred in this panel.'}
        </p>
        <button
          onClick={this.handleReload}
          className="px-4 py-2 text-sm font-medium bg-surface-700 hover:bg-surface-600 text-surface-200 rounded-lg transition-colors"
        >
          Try again
        </button>
      </div>
    )
  }
}
