import { usePipeline } from '@/hooks/usePipeline'
import { useStore } from '@/store'
import { NodeCard } from './NodeCard'
import { PipelineControls } from './PipelineControls'
import { PipelineDebugPanel } from './PipelineDebugPanel'
import { LLMSettings } from './LLMSettings'
import { ComfyUISettings } from './ComfyUISettings'
import { ImageLibrary } from '@/components/image'

export function PipelineView() {
  const { nodeResults, getNodes, debugLog, pipelineStatus } = usePipeline()
  const context = useStore(s => s.context)
  const nodes = getNodes()

  const isEmpty = pipelineStatus === 'idle' && !context.worldConcept && nodes.length === 0

  return (
    <div className="space-y-6">
      <LLMSettings />
      <ComfyUISettings />
      <PipelineControls />

      {/* Node Graph or Empty State */}
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-surface-700 rounded-xl bg-surface-900/30">
          <div className="text-5xl mb-4">🌍</div>
          <h2 className="text-xl font-semibold text-surface-200 mb-2">Start a new adventure</h2>
          <p className="text-sm text-surface-500 mb-6 max-w-sm">
            Enter a world theme above and click <strong className="text-surface-300">Generate World</strong>, or import an existing adventure.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="px-6 py-3 bg-accent-500 hover:bg-accent-600 text-surface-950 font-semibold rounded-lg transition-colors"
            title="Type a prompt above and click Generate World"
          >
            ✨ Generate World
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {nodes.map((node) => (
            <NodeCard
              key={node.id}
              node={node}
              result={nodeResults[node.id]}
            />
          ))}
        </div>
      )}

      {/* Image Library */}
      <div className="border border-surface-800 rounded-xl p-4 bg-surface-900/50">
        <ImageLibrary />
      </div>

      {/* Debug Log */}
      {debugLog.length > 0 && <PipelineDebugPanel log={debugLog} status={pipelineStatus} />}
    </div>
  )
}
