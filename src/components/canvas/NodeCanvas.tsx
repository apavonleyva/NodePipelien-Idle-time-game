/**
 * Main React Flow canvas placeholder. Fully built in Phase 1.
 */

import { useStore } from '@/store';

export function NodeCanvas(): JSX.Element {
  const nodeCount = useStore((s) => s.nodes.length);
  const activeLayer = useStore((s) => s.activeLayer);

  return (
    <div className="flex-1 flex items-center justify-center"
      style={{ backgroundColor: 'var(--game-bg-base)' }}>
      <div className="text-center">
        <p className="text-lg font-semibold mb-2" style={{ color: 'var(--game-text-secondary)' }}>
          Node Canvas
        </p>
        <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
          Layer: {activeLayer} | Nodes: {nodeCount}
        </p>
        <p className="text-sm mt-4" style={{ color: 'var(--game-text-muted)' }}>
          React Flow integration will be added in Phase 1.
        </p>
      </div>
    </div>
  );
}
