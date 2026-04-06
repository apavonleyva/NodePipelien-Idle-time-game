interface Props {
  log: string[]
  status: string
}

export function PipelineDebugPanel({ log, status }: Props) {
  return (
    <div className="bg-surface-900 border border-surface-700 rounded-lg p-4">
      <h3 className="text-sm font-semibold text-surface-300 mb-2">
        Pipeline Log
        <span className={`ml-2 text-xs ${
          status === 'completed' ? 'text-green-400' :
          status === 'failed' ? 'text-red-400' :
          status === 'running' ? 'text-blue-400' :
          'text-surface-500'
        }`}>
          ({status})
        </span>
      </h3>
      <pre className="text-xs text-surface-400 font-mono max-h-48 overflow-y-auto whitespace-pre-wrap">
        {log.join('\n')}
      </pre>
    </div>
  )
}
