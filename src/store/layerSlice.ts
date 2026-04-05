/**
 * Layer slice — manages which graph layer is active/visible.
 */

import type { StateCreator } from 'zustand';
import { eventBus } from '@/core/eventBus';

export type LayerId = 'world' | 'npc' | 'narrative' | 'quest' | 'all';

export interface LayerSlice {
  activeLayer: LayerId;
  visibleLayers: Set<LayerId>;

  setActiveLayer: (layer: LayerId) => void;
  toggleLayerVisibility: (layer: LayerId) => void;
}

export const createLayerSlice: StateCreator<LayerSlice, [], [], LayerSlice> = (set) => ({
  activeLayer: 'all',
  visibleLayers: new Set<LayerId>(['world', 'npc', 'narrative', 'quest', 'all']),

  setActiveLayer: (layer) =>
    set(() => {
      eventBus.emit('layer.changed', { activeLayer: layer });
      return { activeLayer: layer };
    }),

  toggleLayerVisibility: (layer) =>
    set((state) => {
      const next = new Set(state.visibleLayers);
      if (next.has(layer)) {
        next.delete(layer);
      } else {
        next.add(layer);
      }
      return { visibleLayers: next };
    }),
});
