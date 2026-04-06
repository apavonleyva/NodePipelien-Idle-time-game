import type { ImageAsset } from '@shared/image';
import type { GraphNode } from '@/types/nodeTypes';

/**
 * Serialize an image graph node to an ImageAsset for export.
 */
export function serializeImage(node: GraphNode): ImageAsset {
  return node.data as unknown as ImageAsset;
}

/**
 * Deserialize an ImageAsset into a GraphNode for import.
 */
export function deserializeImage(image: ImageAsset, position: { x: number; y: number }): GraphNode {
  return {
    id: image.id,
    entityType: 'image',
    layer: 'world',
    position,
    data: image as unknown as Record<string, unknown>,
    locked: false,
    source: 'import',
  };
}
