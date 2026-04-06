/**
 * useImageGen — hook that wraps ComfyUIImagenAdapter and exposes
 * image generation actions to React components.
 */

import { useRef, useCallback } from 'react'
import { useStore } from '@/store'
import { ComfyUIImagenAdapter } from '@/adapters/comfyui.imagenAdapter'
import type { ComfyUIConfig } from '@/integrations/comfyui/types'

function createAdapter(config: ComfyUIConfig, qwenEndpoint: string) {
  return new ComfyUIImagenAdapter(config, qwenEndpoint)
}

export function useImageGen() {
  const {
    comfyuiConfig,
    qwenEndpoint,
    images,
    generationProgress,
    selectedNodeForImage,
    imageGenPanelOpen,
    nodeImages,
    addImage,
    setGenerationProgress,
    openImageGenPanel,
    closeImageGenPanel,
    assignImageToNode,
    updateComfyUIConfig,
    setQwenEndpoint,
    removeImage,
  } = useStore(s => s)

  // Lazily create the adapter; recreate when config changes
  const adapterRef = useRef<ComfyUIImagenAdapter | null>(null)
  const configKeyRef = useRef('')

  const configKey = `${comfyuiConfig.baseUrl}|${comfyuiConfig.modelName}|${qwenEndpoint}`
  if (adapterRef.current === null || configKeyRef.current !== configKey) {
    adapterRef.current = createAdapter(comfyuiConfig, qwenEndpoint)
    configKeyRef.current = configKey
  }

  const generate = useCallback(
    async (prompt: string, style: string, aspectRatio: string) => {
      setGenerationProgress({ status: 'queued' })
      try {
        const img = await adapterRef.current!.generateImage(prompt, style, aspectRatio, {
          onProgress: (p) => setGenerationProgress(p),
        })
        addImage(img)
        setGenerationProgress({ status: 'completed' })
        return img
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setGenerationProgress({ status: 'error', error: msg })
        throw err
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configKey],
  )

  const inpaint = useCallback(
    async (imageBase64: string, maskBase64: string, prompt: string) => {
      setGenerationProgress({ status: 'queued' })
      try {
        const img = await adapterRef.current!.inpaintImage(imageBase64, maskBase64, prompt, {
          onProgress: (p) => setGenerationProgress(p),
        })
        addImage(img)
        setGenerationProgress({ status: 'completed' })
        return img
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setGenerationProgress({ status: 'error', error: msg })
        throw err
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configKey],
  )

  const editWithQwen = useCallback(
    async (imageBase64: string, instruction: string) => {
      setGenerationProgress({ status: 'queued' })
      try {
        const img = await adapterRef.current!.editImage(imageBase64, instruction, {
          onProgress: (p) => setGenerationProgress(p),
        })
        addImage(img)
        setGenerationProgress({ status: 'completed' })
        return img
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setGenerationProgress({ status: 'error', error: msg })
        throw err
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [configKey],
  )

  const isRunning =
    generationProgress.status === 'queued' || generationProgress.status === 'running'

  return {
    images,
    generationProgress,
    isRunning,
    selectedNodeForImage,
    imageGenPanelOpen,
    nodeImages,
    generate,
    inpaint,
    editWithQwen,
    openImageGenPanel,
    closeImageGenPanel,
    assignImageToNode,
    removeImage,
    updateComfyUIConfig,
    setQwenEndpoint,
    comfyuiConfig,
    qwenEndpoint,
  }
}
