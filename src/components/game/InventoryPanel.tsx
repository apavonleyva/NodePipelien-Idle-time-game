import type { PlayerState } from '@/types/state'
import type { PipelineContextData } from '@/types/pipeline'

interface Props {
  player: PlayerState
  context: PipelineContextData
}

export function InventoryPanel({ player, context }: Props) {
  const items = Object.entries(player.inventory)
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1])

  const getItemName = (id: string) => {
    const def = context.items.find(i => i.id === id)
    return def?.name ?? id.replace('item_', '').replace(/_/g, ' ')
  }

  const getItemRarity = (id: string) => {
    return context.items.find(i => i.id === id)?.rarity ?? 'common'
  }

  const rarityColors: Record<string, string> = {
    common: 'text-surface-300',
    uncommon: 'text-green-400',
    rare: 'text-blue-400',
    epic: 'text-purple-400',
    legendary: 'text-amber-400',
  }

  return (
    <div className="bg-surface-800/50 border border-surface-700 rounded-lg p-4">
      <h2 className="text-sm font-semibold text-surface-300 mb-3">
        Inventory <span className="text-surface-500">({items.length})</span>
      </h2>
      <div className="space-y-1 max-h-64 overflow-y-auto">
        {items.length === 0 ? (
          <p className="text-xs text-surface-500">Empty</p>
        ) : (
          items.map(([id, amount]) => (
            <div key={id} className="flex justify-between text-xs py-0.5">
              <span className={rarityColors[getItemRarity(id)] ?? 'text-surface-300'}>
                {getItemName(id)}
              </span>
              <span className="text-surface-400">{amount}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
