/**
 * ImageDropZone — drag/drop + file picker + paste-from-clipboard.
 * Can be used standalone (creates ImageNode on canvas) or inline (attaches to a node).
 */

import { useCallback, useRef, useState } from 'react';
import { useStore } from '@/store';
import { generateId } from '@/engine/idGenerator';
import { appConfig } from '@config/app.config';
import type { ImageAsset } from '@shared/image';

interface ImageDropZoneProps {
  /** Called when image(s) are successfully ingested. */
  onImagesAdded?: (images: ImageAsset[]) => void;
  /** If provided, attaches images to this node instead of creating ImageNodes. */
  attachToNodeId?: string;
  /** Custom class name for the drop zone. */
  className?: string;
}

/** Read an image File and extract metadata. */
async function processImageFile(file: File): Promise<{
  base64: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
  sizeBytes: number;
  filename: string;
}> {
  const supportedTypes = appConfig.imagen.supportedFormats as readonly string[];
  if (!supportedTypes.includes(file.type)) {
    throw new Error(`Unsupported image format: ${file.type}. Supported: ${supportedTypes.join(', ')}`);
  }

  if (file.size > appConfig.imagen.maxFileSizeBytes) {
    throw new Error(`File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB exceeds ${appConfig.imagen.maxFileSizeBytes / 1024 / 1024}MB limit.`);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      const img = new Image();
      img.onload = () => {
        resolve({
          base64,
          mimeType: file.type as 'image/png' | 'image/jpeg' | 'image/webp',
          width: img.naturalWidth,
          height: img.naturalHeight,
          sizeBytes: file.size,
          filename: file.name,
        });
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
      img.src = base64;
    };
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/** Extract image files from a DataTransfer (drop or paste). */
function extractImageFiles(dataTransfer: DataTransfer): File[] {
  const files: File[] = [];
  const supportedTypes = appConfig.imagen.supportedFormats as readonly string[];
  for (let i = 0; i < dataTransfer.files.length; i++) {
    const file = dataTransfer.files[i];
    if (supportedTypes.includes(file.type)) {
      files.push(file);
    }
  }
  return files;
}

export function ImageDropZone({ onImagesAdded, attachToNodeId, className }: ImageDropZoneProps): JSX.Element {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addImage = useStore((s) => s.addImage);
  const attachImageToNode = useStore((s) => s.attachImageToNode);

  const ingestFiles = useCallback(async (files: File[], sourceType: ImageAsset['sourceType']) => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setError(null);

    const ingested: ImageAsset[] = [];
    const existingIds = new Set(Object.keys(useStore.getState().images));

    for (const file of files) {
      try {
        const processed = await processImageFile(file);
        const id = generateId('image', file.name.replace(/\.[^.]+$/, ''), existingIds);
        existingIds.add(id);

        const imageAsset: ImageAsset = {
          id,
          filename: processed.filename,
          mimeType: processed.mimeType,
          width: processed.width,
          height: processed.height,
          sizeBytes: processed.sizeBytes,
          sourceType,
          attachedNodeIds: attachToNodeId ? [attachToNodeId] : [],
        };

        addImage(imageAsset);

        if (attachToNodeId) {
          attachImageToNode(id, attachToNodeId);
        }

        ingested.push(imageAsset);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to process image');
      }
    }

    if (ingested.length > 0) {
      onImagesAdded?.(ingested);
    }

    setIsProcessing(false);
  }, [addImage, attachImageToNode, attachToNodeId, onImagesAdded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = extractImageFiles(e.dataTransfer);
    if (files.length > 0) {
      void ingestFiles(files, 'upload');
    }
  }, [ingestFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      void ingestFiles(files, 'upload');
    }
    // Reset input so the same file can be re-selected
    e.target.value = '';
  }, [ingestFiles]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div
      className={`relative ${className ?? ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <button
        type="button"
        onClick={handleClick}
        disabled={isProcessing}
        className="w-full rounded-lg p-4 text-center transition-all cursor-pointer"
        style={{
          border: `2px dashed ${isDragOver ? 'var(--game-accent)' : 'var(--game-border)'}`,
          backgroundColor: isDragOver ? 'var(--game-accent)11' : 'var(--game-bg-elevated)',
          color: 'var(--game-text-secondary)',
        }}
      >
        {isProcessing ? (
          <span className="animate-pulse">Processing...</span>
        ) : (
          <>
            <div className="text-2xl mb-1">{'\uD83D\uDDBC\uFE0F'}</div>
            <div className="text-sm">Drop images here or click to browse</div>
            <div className="text-[10px] mt-1" style={{ color: 'var(--game-text-muted)' }}>
              PNG, JPG, WEBP up to {appConfig.imagen.maxFileSizeBytes / 1024 / 1024}MB
            </div>
          </>
        )}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept={appConfig.imagen.supportedFormats.join(',')}
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {error && (
        <div
          className="mt-2 rounded px-3 py-2 text-xs"
          style={{ backgroundColor: 'var(--game-error)22', color: 'var(--game-error)' }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
