import type { PipelineNode } from '@/pipeline/PipelineNode'
import type { NodeResult } from '@/types/pipeline'
import { useImageGen } from '@/hooks/useImageGen'

interface Props {
  node: PipelineNode
  result?: NodeResult
}

const STATUS_COLORS: Record<string, string> = {
  idle: 'border-surface-700 bg-surface-900',
  running: 'border-blue-500 bg-blue-500/10 animate-pulse',
  completed: 'border-green-500 bg-green-500/10',
  failed: 'border-red-500 bg-red-500/10',
  cached: 'border-amber-500 bg-amber-500/10',
  skipped: 'border-surface-600 bg-surface-800 opacity-50',
}

const STATUS_BADGES: Record<string, string> = {
  idle: 'Idle',
  running: 'Running...',
  completed: 'Done',
  failed: 'Failed',
  cached: 'Cached',
  skipped: 'Skipped',
}

export function NodeCard({ node, result }: Props) {
  const status = result?.status ?? 'idle'
  const colorClass = STATUS_COLORS[status] ?? STATUS_COLORS.idle
  const { openImageGenPanel, nodeImages, comfyuiConfig } = useImageGen()
  const assignedImageUrl = nodeImages[node.id]

  return (
    <div className={`border rounded-lg p-4 transition-all duration-300 ${colorClass}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-sm">{node.name}</h3>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          status === 'completed' ? 'bg-green-500/20 text-green-400' :
          status === 'failed' ? 'bg-red-500/20 text-red-400' :
          status === 'running' ? 'bg-blue-500/20 text-blue-400' :
          status === 'cached' ? 'bg-amber-500/20 text-amber-400' :
          'bg-surface-700 text-surface-400'
        }`}>
          {STATUS_BADGES[status]}
        </span>
      </div>

      <p className="text-xs text-surface-400 mb-3">{node.description}</p>

      {/* Assigned image thumbnail */}
      {assignedImageUrl && (
        <div className="mb-3 rounded overflow-hidden border border-surface-700">
          <img
            src={assignedImageUrl}
            alt="Node image"
            className="w-full h-24 object-cover"
          />
        </div>
      )}

      {/* Inputs/Outputs */}
      <div className="flex gap-4 text-xs">
        <div>
          <span className="text-surface-500">In:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {node.inputs.map(i => (
              <span key={i.name} className="bg-surface-800 px-1.5 py-0.5 rounded text-surface-300">
                {i.name}
              </span>
            ))}
          </div>
        </div>
        <div>
          <span className="text-surface-500">Out:</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {node.outputs.map(o => (
              <span key={o.name} className="bg-surface-800 px-1.5 py-0.5 rounded text-accent-400">
                {o.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Dependencies */}
      {node.dependencies.length > 0 && (
        <div className="mt-2 text-xs text-surface-500">
          Depends on: {node.dependencies.join(', ')}
        </div>
      )}

      {/* Duration */}
      {result && result.duration > 0 && (
        <div className="mt-2 text-xs text-surface-500">
          {result.duration.toFixed(0)}ms
        </div>
      )}

      {/* Error */}
      {result?.error && (
        <div className="mt-2 text-xs text-red-400 bg-red-500/10 rounded p-2">
          {result.error}
        </div>
      )}

      {/* Validation errors */}
      {result?.validationErrors && result.validationErrors.length > 0 && (
        <div className="mt-2 text-xs text-amber-400">
          {result.validationErrors.map((e, i) => <div key={i}>{e}</div>)}
        </div>
      )}

      {/* Generate Image button — shown when ComfyUI is enabled */}
      {comfyuiConfig.enabled && (
        <button
          onClick={() => openImageGenPanel(node.id)}
          className="mt-3 w-full text-xs py-1.5 border border-surface-600 hover:border-accent-500 hover:text-accent-400 text-surface-400 rounded transition-colors"
        >
          {assignedImageUrl ? '🎨 Replace Image' : '🎨 Generate Image'}
        </button>
      )}
    </div>
  )
}
