/** ImageLibrary — grid of all generated images in the current session. */

import { useImageGen } from '@/hooks/useImageGen'

export function ImageLibrary() {
  const { images, selectedNodeForImage, assignImageToNode, removeImage } = useImageGen()

  if (images.length === 0) {
    return (
      <div className="text-center py-8 text-surface-500 text-sm">
        No images generated yet. Open a node and click "Generate Image".
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-surface-300">
          Generated Images ({images.length})
        </h3>
        {selectedNodeForImage && (
          <span className="text-xs text-accent-400">
            Click an image to assign to selected node
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {images.map((img) => (
          <div
            key={img.id}
            className="group relative aspect-square rounded overflow-hidden border border-surface-700 hover:border-accent-500 transition-colors cursor-pointer"
            onClick={() => {
              if (selectedNodeForImage) {
                assignImageToNode(img.id, selectedNodeForImage)
              }
            }}
            title={img.prompt}
          >
            <img
              src={img.url}
              alt={img.prompt}
              className="w-full h-full object-cover"
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
              {selectedNodeForImage && (
                <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium">
                  Assign
                </span>
              )}
            </div>

            {/* Node badge */}
            {img.nodeId && (
              <div className="absolute top-1 left-1 bg-accent-500/80 text-white text-xs px-1 rounded">
                {img.nodeId}
              </div>
            )}

            {/* Remove button */}
            <button
              className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-red-600/80 hover:bg-red-600 text-white rounded w-5 h-5 flex items-center justify-center text-xs transition-opacity"
              onClick={(e) => {
                e.stopPropagation()
                removeImage(img.id)
              }}
              title="Remove image"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
