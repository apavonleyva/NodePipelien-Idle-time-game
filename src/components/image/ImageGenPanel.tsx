/**
 * ImageGenPanel — modal for generating images for a selected pipeline node.
 *
 * Tabs:
 *   Generate  — text-to-image with Flux1-dev
 *   Gen Edit  — inpainting with drawn mask
 *   Qwen Edit — instruction-based edit via Qwen2-VL
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { useImageGen } from '@/hooks/useImageGen'
import { ASPECT_RATIOS, STYLE_PRESETS } from '@/integrations/comfyui/types'
import type { GeneratedImage } from '@/integrations/comfyui/types'

type Tab = 'generate' | 'gen-edit' | 'qwen-edit'

export function ImageGenPanel() {
  const {
    generationProgress,
    isRunning,
    selectedNodeForImage,
    imageGenPanelOpen,
    closeImageGenPanel,
    assignImageToNode,
    generate,
    inpaint,
    editWithQwen,
  } = useImageGen()

  const [tab, setTab] = useState<Tab>('generate')
  const [latestImage, setLatestImage] = useState<GeneratedImage | null>(null)

  // Reset on open
  useEffect(() => {
    if (imageGenPanelOpen) {
      setLatestImage(null)
    }
  }, [imageGenPanelOpen])

  if (!imageGenPanelOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) closeImageGenPanel() }}
    >
      <div className="bg-surface-900 border border-surface-700 rounded-xl w-full max-w-2xl mx-4 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-700">
          <div>
            <h2 className="text-base font-semibold">Generate Image</h2>
            {selectedNodeForImage && (
              <p className="text-xs text-surface-500 mt-0.5">Node: {selectedNodeForImage}</p>
            )}
          </div>
          <button
            onClick={closeImageGenPanel}
            className="text-surface-400 hover:text-surface-200 text-xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-surface-700 px-5">
          {(['generate', 'gen-edit', 'qwen-edit'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-2.5 px-4 text-sm transition-colors border-b-2 -mb-px ${
                tab === t
                  ? 'border-accent-500 text-accent-400'
                  : 'border-transparent text-surface-400 hover:text-surface-200'
              }`}
            >
              {t === 'generate' ? 'Generate' : t === 'gen-edit' ? 'Gen Edit' : 'Qwen Edit'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'generate' && (
            <GenerateTab
              isRunning={isRunning}
              onGenerate={async (prompt, style, ratio) => {
                const img = await generate(prompt, style, ratio)
                setLatestImage(img)
              }}
            />
          )}
          {tab === 'gen-edit' && (
            <GenEditTab
              isRunning={isRunning}
              onInpaint={async (imgB64, maskB64, prompt) => {
                const img = await inpaint(imgB64, maskB64, prompt)
                setLatestImage(img)
              }}
            />
          )}
          {tab === 'qwen-edit' && (
            <QwenEditTab
              isRunning={isRunning}
              onEdit={async (imgB64, instruction) => {
                const img = await editWithQwen(imgB64, instruction)
                setLatestImage(img)
              }}
            />
          )}

          {/* Progress */}
          <ProgressBar progress={generationProgress} />

          {/* Preview + Add to node */}
          {latestImage && (
            <div className="space-y-3">
              <div className="rounded overflow-hidden border border-surface-700">
                <img src={latestImage.url} alt="Generated" className="w-full object-contain max-h-64" />
              </div>
              {selectedNodeForImage && (
                <button
                  onClick={() => {
                    assignImageToNode(latestImage.id, selectedNodeForImage)
                    closeImageGenPanel()
                  }}
                  className="w-full py-2 bg-accent-500 hover:bg-accent-600 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Add to Node
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Generate Tab ─────────────────────────────────────────────────────────────

function GenerateTab({
  isRunning,
  onGenerate,
}: {
  isRunning: boolean
  onGenerate: (prompt: string, style: string, ratio: string) => Promise<void>
}) {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState(STYLE_PRESETS[0].value)
  const [ratio, setRatio] = useState(ASPECT_RATIOS[0].value)

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs text-surface-400 mb-1 block">Prompt</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="Describe the image you want to generate…"
          className="w-full bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-sm text-surface-200 focus:border-accent-500 focus:outline-none resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-surface-400 mb-1 block">Style</label>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="w-full bg-surface-800 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
          >
            {STYLE_PRESETS.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-surface-400 mb-1 block">Aspect Ratio</label>
          <select
            value={ratio}
            onChange={(e) => setRatio(e.target.value)}
            className="w-full bg-surface-800 border border-surface-600 rounded px-3 py-1.5 text-xs text-surface-200 focus:border-accent-500 focus:outline-none"
          >
            {ASPECT_RATIOS.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        disabled={isRunning || !prompt.trim()}
        onClick={() => onGenerate(prompt.trim(), style, ratio).catch(() => {})}
        className="w-full py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
      >
        {isRunning ? 'Generating…' : 'Generate'}
      </button>
    </div>
  )
}

// ─── Gen Edit Tab ─────────────────────────────────────────────────────────────

function GenEditTab({
  isRunning,
  onInpaint,
}: {
  isRunning: boolean
  onInpaint: (imageBase64: string, maskBase64: string, prompt: string) => Promise<void>
}) {
  const [sourceImage, setSourceImage] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [brushSize, setBrushSize] = useState(20)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const isDrawing = useRef(false)

  const handleImageFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result
      if (typeof result === 'string') setSourceImage(result)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file?.type.startsWith('image/')) handleImageFile(file)
  }, [handleImageFile])

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    for (const item of Array.from(e.clipboardData.items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) { handleImageFile(file); break }
      }
    }
  }, [handleImageFile])

  const startDraw = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    isDrawing.current = true
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (canvas.height / rect.height)
    ctx.beginPath()
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2)
    ctx.fill()
  }, [brushSize])

  const moveDraw = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (canvas.height / rect.height)
    ctx.beginPath()
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2)
    ctx.fill()
  }, [brushSize])

  const stopDraw = useCallback(() => { isDrawing.current = false }, [])

  const clearMask = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
  }, [])

  const getMaskBase64 = useCallback((): string | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    // Build white-on-black mask
    const out = document.createElement('canvas')
    out.width = canvas.width
    out.height = canvas.height
    const ctx = out.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, out.width, out.height)
    ctx.drawImage(canvas, 0, 0)
    return out.toDataURL('image/png').split(',')[1] ?? null
  }, [])

  // Init canvas when image loads
  const handleImgLoad = useCallback(() => {
    const img = imgRef.current
    const canvas = canvasRef.current
    if (!img || !canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = 'rgba(255, 60, 60, 0.6)'
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.6)'
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
  }, [])

  const handleSubmit = useCallback(() => {
    if (!sourceImage || !prompt.trim()) return
    const maskB64 = getMaskBase64()
    if (!maskB64) return
    const imgB64 = sourceImage.split(',')[1] ?? sourceImage
    onInpaint(imgB64, maskB64, prompt.trim()).catch(() => {})
  }, [sourceImage, prompt, getMaskBase64, onInpaint])

  return (
    <div className="space-y-4">
      {!sourceImage ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onPaste={handlePaste}
          tabIndex={0}
          className="border-2 border-dashed border-surface-600 rounded-lg p-8 text-center text-surface-400 text-sm cursor-pointer hover:border-surface-500 focus:outline-none focus:border-accent-500"
          onClick={() => document.getElementById('gen-edit-file')?.click()}
        >
          Drop / paste / click to upload source image
          <input
            id="gen-edit-file"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageFile(f) }}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative rounded overflow-hidden border border-surface-700 select-none" style={{ cursor: 'crosshair' }}>
            <img
              ref={imgRef}
              src={sourceImage}
              alt="Source"
              className="w-full"
              draggable={false}
              onLoad={handleImgLoad}
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ touchAction: 'none' }}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={stopDraw}
              onPointerLeave={stopDraw}
            />
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-surface-400">Brush:</span>
            <input
              type="range" min={5} max={80} value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value))}
              className="flex-1 accent-amber-500"
            />
            <span className="text-surface-300 w-6 text-right">{brushSize}</span>
            <button onClick={clearMask} className="text-red-400 hover:text-red-300 underline">Clear</button>
            <button
              onClick={() => setSourceImage(null)}
              className="text-surface-500 hover:text-surface-300 underline"
            >
              Change
            </button>
          </div>
        </div>
      )}

      <div>
        <label className="text-xs text-surface-400 mb-1 block">Inpaint Prompt</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Describe what to paint in the masked area…"
          className="w-full bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-sm text-surface-200 focus:border-accent-500 focus:outline-none resize-none"
        />
      </div>

      <button
        disabled={isRunning || !sourceImage || !prompt.trim()}
        onClick={handleSubmit}
        className="w-full py-2.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
      >
        {isRunning ? 'Generating…' : 'Generate Inpaint'}
      </button>
    </div>
  )
}

// ─── Qwen Edit Tab ────────────────────────────────────────────────────────────

function QwenEditTab({
  isRunning,
  onEdit,
}: {
  isRunning: boolean
  onEdit: (imageBase64: string, instruction: string) => Promise<void>
}) {
  const [sourceImage, setSourceImage] = useState<string | null>(null)
  const [instruction, setInstruction] = useState('')

  const handleImageFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result
      if (typeof result === 'string') setSourceImage(result)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!sourceImage || !instruction.trim()) return
    const imgB64 = sourceImage.split(',')[1] ?? sourceImage
    onEdit(imgB64, instruction.trim()).catch(() => {})
  }, [sourceImage, instruction, onEdit])

  return (
    <div className="space-y-4">
      {!sourceImage ? (
        <div
          className="border-2 border-dashed border-surface-600 rounded-lg p-8 text-center text-surface-400 text-sm cursor-pointer hover:border-surface-500"
          onClick={() => document.getElementById('qwen-edit-file')?.click()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file?.type.startsWith('image/')) handleImageFile(file)
          }}
          onDragOver={(e) => e.preventDefault()}
        >
          Drop / click to upload source image
          <input
            id="qwen-edit-file"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageFile(f) }}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="rounded overflow-hidden border border-surface-700">
            <img src={sourceImage} alt="Source" className="w-full object-contain max-h-48" />
          </div>
          <button
            onClick={() => setSourceImage(null)}
            className="text-xs text-surface-500 hover:text-surface-300 underline"
          >
            Change image
          </button>
        </div>
      )}

      <div>
        <label className="text-xs text-surface-400 mb-1 block">Edit Instruction</label>
        <input
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder='e.g. "make it darker", "add snow", "change armor to red"'
          className="w-full bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 text-sm text-surface-200 focus:border-accent-500 focus:outline-none"
        />
        <p className="text-xs text-surface-500 mt-1">
          Qwen2-VL will interpret the instruction, then Flux1-dev generates the result.
        </p>
      </div>

      <button
        disabled={isRunning || !sourceImage || !instruction.trim()}
        onClick={handleSubmit}
        className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
      >
        {isRunning ? 'Editing…' : 'Edit with Qwen'}
      </button>
    </div>
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function ProgressBar({ progress }: { progress: { status: string; step?: number; totalSteps?: number; currentNode?: string; error?: string } }) {
  if (progress.status === 'idle') return null

  const pct =
    progress.step != null && progress.totalSteps != null && progress.totalSteps > 0
      ? Math.round((progress.step / progress.totalSteps) * 100)
      : null

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className={
          progress.status === 'error' ? 'text-red-400' :
          progress.status === 'completed' ? 'text-green-400' :
          'text-surface-400'
        }>
          {progress.status === 'queued' && 'Queued…'}
          {progress.status === 'running' && (progress.currentNode ? `Running: ${progress.currentNode}` : 'Running…')}
          {progress.status === 'completed' && 'Complete'}
          {progress.status === 'error' && `Error: ${progress.error ?? 'Unknown'}`}
        </span>
        {pct != null && <span className="text-surface-400">{pct}%</span>}
      </div>

      {progress.status !== 'error' && progress.status !== 'completed' && (
        <div className="h-1.5 bg-surface-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              progress.status === 'completed' ? 'bg-green-500' : 'bg-accent-500'
            }`}
            style={{ width: pct != null ? `${pct}%` : '100%' }}
          />
        </div>
      )}

      {progress.status === 'completed' && (
        <div className="h-1.5 bg-green-500 rounded-full" />
      )}
    </div>
  )
}
