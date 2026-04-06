import type { WorldState } from '@/types/state'
import type { PipelineContextData } from '@/types/pipeline'

interface Props {
  world: WorldState
  context: PipelineContextData
}

export function MapPanel({ world, context }: Props) {
  const currentBiome = context.biomes.find(b => b.id === world.currentBiomeId)

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">World Map</h2>

      {currentBiome && (
        <div className="mb-3 bg-accent-500/10 border border-accent-500/30 rounded-lg p-3">
          <div className="text-sm font-medium text-accent-400">{currentBiome.name}</div>
          <p className="text-xs text-surface-400 mt-1">{currentBiome.description}</p>
        </div>
      )}

      <div className="space-y-1">
        {context.biomes.map(biome => {
          const isUnlocked = world.unlockedBiomeIds.includes(biome.id)
          const isCurrent = biome.id === world.currentBiomeId
          return (
            <div
              key={biome.id}
              className={`flex items-center justify-between text-xs px-2 py-1.5 rounded ${
                isCurrent ? 'bg-accent-500/20 text-accent-400' :
                isUnlocked ? 'text-surface-300' :
                'text-surface-600'
              }`}
            >
              <span>{isUnlocked ? biome.name : '???'}</span>
              {biome.tier && <span className="text-surface-500">T{biome.tier}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
