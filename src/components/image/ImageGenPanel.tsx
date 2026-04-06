/**
 * ImageGenPanel — modal with three tabs:
 *  1. Generate  — text-to-image via ComfyUI Flux1-dev
 *  2. Gen Edit  — image upload + mask drawing + inpainting
 *  3. Qwen Edit — image upload + instruction → Qwen-enhanced prompt → generate
 */

import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '@/store';
import { getComfyUIAdapter } from '@/adapters/comfyui.imagenAdapter';
import { ImageLibrary } from './ImageLibrary';
import type { GeneratedImage } from '@/store/imageGenSlice';

type Tab = 'generate' | 'gen-edit' | 'qwen-edit';

const STYLES = [
  { value: 'realistic', label: 'Realistic' },
  { value: 'anime', label: 'Anime' },
  { value: 'painterly', label: 'Painterly' },
  { value: 'concept-art', label: 'Concept Art' },
] as const;

type StyleValue = (typeof STYLES)[number]['value'];

const ASPECT_RATIOS: Record<string, { w: number; h: number }> = {
  '1:1': { w: 512, h: 512 },
  '16:9': { w: 896, h: 512 },
  '9:16': { w: 512, h: 896 },
  '4:3': { w: 680, h: 512 },
};

const STYLE_SUFFIXES: Record<StyleValue, string> = {
  realistic: ', photorealistic, detailed, 8k',
  anime: ', anime style, cel shading, vibrant',
  painterly: ', oil painting, brush strokes, impressionist',
  'concept-art': ', concept art, matte painting, cinematic',
};

function makeGeneratedId(): string {
  return `gen_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Generate Tab ─────────────────────────────────────────────────────────────

function GenerateTab(): JSX.Element {
  const comfyuiConfig = useStore((s) => s.comfyuiConfig);
  const selectedNodeForImage = useStore((s) => s.selectedNodeForImage);
  const nodes = useStore((s) => s.nodes);
  const addGeneratedImage = useStore((s) => s.addGeneratedImage);
  const assignImageToNode = useStore((s) => s.assignImageToNode);
  const setGenerationProgress = useStore((s) => s.setGenerationProgress);
  const generationProgress = useStore((s) => s.generationProgress);

  // Pre-fill prompt from selected node description
  const selectedNode = nodes.find((n) => n.id === selectedNodeForImage);
  const nodeDesc =
    (selectedNode?.data as Record<string, unknown> | undefined)?.['description'] ??
    (selectedNode?.data as Record<string, unknown> | undefined)?.['premise'] ??
    '';
  const defaultPrompt = typeof nodeDesc === 'string' ? nodeDesc : '';

  const [prompt, setPrompt] = useState(defaultPrompt);
  const [style, setStyle] = useState<StyleValue>('realistic');
  const [ratio, setRatio] = useState('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [lastImageId, setLastImageId] = useState<string | null>(null);

  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  const handleGenerate = useCallback(async () => {
    if (!comfyuiConfig.enabled) {
      setError('ComfyUI is disabled. Enable it in Settings.');
      return;
    }
    if (!prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }

    setError(null);
    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      const { w, h } = ASPECT_RATIOS[ratio] ?? ASPECT_RATIOS['1:1']!;
      const fullPrompt = prompt.trim() + STYLE_SUFFIXES[style];

      const adapter = getComfyUIAdapter({
        comfyuiUrl: comfyuiConfig.url,
        unetModel: comfyuiConfig.unetModel,
        vaeModel: comfyuiConfig.vaeModel,
        clipL: comfyuiConfig.clipL,
        clipG: comfyuiConfig.clipG,
        t5xxl: comfyuiConfig.t5xxl,
        sdCheckpoint: comfyuiConfig.sdCheckpoint,
        qwenOllamaUrl: useStore.getState().qwenEndpoint,
      });

      const jobId = await adapter.submit({
        prompt: fullPrompt,
        negativePrompt: 'blurry, deformed, low quality',
        width: w,
        height: h,
        workflowId: 'flux1dev',
      });

      // Poll until done
      let done = false;
      while (!done) {
        await new Promise<void>((r) => setTimeout(r, 500));
        const status = await adapter.getStatus(jobId);
        setGenerationProgress(status.progress ?? 0);

        if (status.status === 'completed' && status.result) {
          const img: GeneratedImage = {
            id: makeGeneratedId(),
            imageBase64: status.result.imageBase64,
            prompt: fullPrompt,
            timestamp: Date.now(),
          };
          addGeneratedImage(img);
          setLastImageId(img.id);
          setResultImage(img.imageBase64);
          done = true;
        } else if (status.status === 'failed' || status.status === 'cancelled') {
          setError(status.error ?? 'Generation failed.');
          done = true;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  }, [prompt, style, ratio, comfyuiConfig, addGeneratedImage, setGenerationProgress]);

  const handleAddToNode = useCallback(() => {
    if (!lastImageId || !selectedNodeForImage) return;
    assignImageToNode(lastImageId, selectedNodeForImage);
  }, [lastImageId, selectedNodeForImage, assignImageToNode]);

  return (
    <div className="flex flex-col gap-3 p-4">
      <div>
        <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
          Prompt
        </label>
        <textarea
          className="w-full px-2 py-1.5 text-xs rounded resize-y"
          style={{ ...inputStyle, minHeight: 72 }}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the image..."
          disabled={isGenerating}
        />
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
            Style
          </label>
          <select
            className="w-full px-2 py-1.5 text-xs rounded"
            style={inputStyle}
            value={style}
            onChange={(e) => setStyle(e.target.value as StyleValue)}
            disabled={isGenerating}
          >
            {STYLES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
            Aspect Ratio
          </label>
          <select
            className="w-full px-2 py-1.5 text-xs rounded"
            style={inputStyle}
            value={ratio}
            onChange={(e) => setRatio(e.target.value)}
            disabled={isGenerating}
          >
            {Object.keys(ASPECT_RATIOS).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        className="w-full px-3 py-2 text-xs rounded font-semibold transition-colors"
        style={{
          backgroundColor: isGenerating ? 'var(--game-bg-elevated)' : 'var(--game-accent)',
          color: isGenerating ? 'var(--game-text-muted)' : 'var(--game-bg-base)',
        }}
        onClick={() => void handleGenerate()}
        disabled={isGenerating}
      >
        {isGenerating ? `Generating… ${generationProgress}%` : 'Generate'}
      </button>

      {/* Progress bar */}
      {isGenerating && (
        <div className="w-full rounded-full overflow-hidden h-1.5" style={{ backgroundColor: 'var(--game-bg-elevated)' }}>
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${generationProgress}%`, backgroundColor: 'var(--game-accent)' }}
          />
        </div>
      )}

      {error && (
        <div className="text-xs px-3 py-2 rounded" style={{ backgroundColor: 'var(--game-error)22', color: 'var(--game-error)' }}>
          {error}
        </div>
      )}

      {resultImage && (
        <div className="flex flex-col gap-2">
          <img src={resultImage} alt="Generated" className="w-full rounded" style={{ border: '1px solid var(--game-border)' }} />
          {selectedNodeForImage && lastImageId && (
            <button
              className="w-full px-3 py-1.5 text-xs rounded font-medium"
              style={{ backgroundColor: 'var(--game-success, #22c55e)', color: 'white' }}
              onClick={handleAddToNode}
            >
              Add to Node
            </button>
          )}
        </div>
      )}

      <div className="border-t pt-3" style={{ borderColor: 'var(--game-border)' }}>
        <p className="text-[10px] mb-2 font-semibold uppercase tracking-wider" style={{ color: 'var(--game-text-muted)' }}>
          Library
        </p>
        <ImageLibrary />
      </div>
    </div>
  );
}

// ─── Gen Edit Tab ─────────────────────────────────────────────────────────────

function GenEditTab(): JSX.Element {
  const comfyuiConfig = useStore((s) => s.comfyuiConfig);
  const addGeneratedImage = useStore((s) => s.addGeneratedImage);
  const setGenerationProgress = useStore((s) => s.setGenerationProgress);
  const generationProgress = useStore((s) => s.generationProgress);
  const selectedNodeForImage = useStore((s) => s.selectedNodeForImage);
  const assignImageToNode = useStore((s) => s.assignImageToNode);

  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [lastImageId, setLastImageId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  // Image drop/select handler
  const handleImageFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setSourceImage(dataUrl);
      // Clear canvas when a new image is loaded
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) handleImageFile(file);
  }, [handleImageFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    e.target.value = '';
  }, [handleImageFile]);

  // Canvas mask drawing
  const startDraw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.arc(e.clientX - rect.left, e.clientY - rect.top, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
  }, []);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.arc(e.clientX - rect.left, e.clientY - rect.top, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
  }, []);

  const stopDraw = useCallback(() => {
    isDrawingRef.current = false;
  }, []);

  const clearMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getMaskBase64 = useCallback((): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.toDataURL('image/png');
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!sourceImage) { setError('Upload a source image first.'); return; }
    if (!prompt.trim()) { setError('Enter an inpainting prompt.'); return; }
    if (!comfyuiConfig.enabled) { setError('ComfyUI is disabled.'); return; }

    const maskBase64 = getMaskBase64();
    if (!maskBase64) { setError('Could not read mask canvas.'); return; }

    setError(null);
    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      const adapter = getComfyUIAdapter({
        comfyuiUrl: comfyuiConfig.url,
        unetModel: comfyuiConfig.unetModel,
        vaeModel: comfyuiConfig.vaeModel,
        clipL: comfyuiConfig.clipL,
        clipG: comfyuiConfig.clipG,
        t5xxl: comfyuiConfig.t5xxl,
        sdCheckpoint: comfyuiConfig.sdCheckpoint,
        qwenOllamaUrl: useStore.getState().qwenEndpoint,
      });

      const jobId = await adapter.submit({
        prompt: prompt.trim(),
        negativePrompt: 'blurry, deformed',
        workflowId: 'fluxInpaint',
        sourceImageBase64: sourceImage,
        maskBase64,
        width: 512,
        height: 512,
      });

      let done = false;
      while (!done) {
        await new Promise<void>((r) => setTimeout(r, 500));
        const status = await adapter.getStatus(jobId);
        setGenerationProgress(status.progress ?? 0);

        if (status.status === 'completed' && status.result) {
          const img: GeneratedImage = {
            id: makeGeneratedId(),
            imageBase64: status.result.imageBase64,
            prompt: prompt.trim(),
            timestamp: Date.now(),
          };
          addGeneratedImage(img);
          setLastImageId(img.id);
          setResultImage(img.imageBase64);
          done = true;
        } else if (status.status === 'failed' || status.status === 'cancelled') {
          setError(status.error ?? 'Inpainting failed.');
          done = true;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  }, [sourceImage, prompt, comfyuiConfig, getMaskBase64, setGenerationProgress]);

  const handleAddToNode = useCallback(() => {
    if (!lastImageId || !selectedNodeForImage) return;
    assignImageToNode(lastImageId, selectedNodeForImage);
  }, [lastImageId, selectedNodeForImage, assignImageToNode]);

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Image drop zone */}
      {!sourceImage ? (
        <div
          className="rounded-lg p-6 text-center text-xs cursor-pointer"
          style={{ border: '2px dashed var(--game-border)', color: 'var(--game-text-muted)', backgroundColor: 'var(--game-bg-elevated)' }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => document.getElementById('gen-edit-file-input')?.click()}
        >
          Drop source image or click to browse
          <input id="gen-edit-file-input" type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
        </div>
      ) : (
        <div className="relative">
          <img src={sourceImage} alt="Source" className="w-full rounded" style={{ border: '1px solid var(--game-border)' }} />
          <canvas
            ref={canvasRef}
            width={512}
            height={512}
            className="absolute inset-0 w-full h-full rounded opacity-60 cursor-crosshair"
            style={{ mixBlendMode: 'screen' }}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
          />
          <div className="flex gap-2 mt-1">
            <button className="text-[10px] px-2 py-1 rounded" style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }} onClick={clearMask}>
              Clear mask
            </button>
            <button className="text-[10px] px-2 py-1 rounded" style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }} onClick={() => setSourceImage(null)}>
              Change image
            </button>
          </div>
          <p className="text-[10px] mt-1" style={{ color: 'var(--game-text-muted)' }}>
            Draw white over the area to edit.
          </p>
        </div>
      )}

      <div>
        <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
          Inpaint Prompt
        </label>
        <textarea
          className="w-full px-2 py-1.5 text-xs rounded resize-y"
          style={{ ...inputStyle, minHeight: 60 }}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe what should appear in the masked area..."
          disabled={isGenerating}
        />
      </div>

      <button
        className="w-full px-3 py-2 text-xs rounded font-semibold transition-colors"
        style={{ backgroundColor: isGenerating ? 'var(--game-bg-elevated)' : 'var(--game-accent)', color: isGenerating ? 'var(--game-text-muted)' : 'var(--game-bg-base)' }}
        onClick={() => void handleGenerate()}
        disabled={isGenerating}
      >
        {isGenerating ? `Inpainting… ${generationProgress}%` : 'Generate (Inpaint)'}
      </button>

      {isGenerating && (
        <div className="w-full rounded-full overflow-hidden h-1.5" style={{ backgroundColor: 'var(--game-bg-elevated)' }}>
          <div className="h-full transition-all" style={{ width: `${generationProgress}%`, backgroundColor: 'var(--game-accent)' }} />
        </div>
      )}

      {error && (
        <div className="text-xs px-3 py-2 rounded" style={{ backgroundColor: 'var(--game-error)22', color: 'var(--game-error)' }}>{error}</div>
      )}

      {resultImage && (
        <div className="flex flex-col gap-2">
          <img src={resultImage} alt="Inpainted result" className="w-full rounded" style={{ border: '1px solid var(--game-border)' }} />
          {selectedNodeForImage && lastImageId && (
            <button
              className="w-full px-3 py-1.5 text-xs rounded font-medium"
              style={{ backgroundColor: 'var(--game-success, #22c55e)', color: 'white' }}
              onClick={handleAddToNode}
            >
              Add to Node
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Qwen Edit Tab ────────────────────────────────────────────────────────────

function QwenEditTab(): JSX.Element {
  const comfyuiConfig = useStore((s) => s.comfyuiConfig);
  const qwenEndpoint = useStore((s) => s.qwenEndpoint);
  const addGeneratedImage = useStore((s) => s.addGeneratedImage);
  const selectedNodeForImage = useStore((s) => s.selectedNodeForImage);
  const assignImageToNode = useStore((s) => s.assignImageToNode);

  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [lastImageId, setLastImageId] = useState<string | null>(null);

  const handleImageFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => setSourceImage(reader.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) handleImageFile(file);
  }, [handleImageFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    e.target.value = '';
  }, [handleImageFile]);

  const handleEdit = useCallback(async () => {
    if (!sourceImage) { setError('Upload a source image first.'); return; }
    if (!instruction.trim()) { setError('Enter an edit instruction.'); return; }
    if (!comfyuiConfig.enabled) { setError('ComfyUI is disabled.'); return; }

    setError(null);
    setIsEditing(true);

    try {
      const adapter = getComfyUIAdapter({
        comfyuiUrl: comfyuiConfig.url,
        unetModel: comfyuiConfig.unetModel,
        vaeModel: comfyuiConfig.vaeModel,
        clipL: comfyuiConfig.clipL,
        clipG: comfyuiConfig.clipG,
        t5xxl: comfyuiConfig.t5xxl,
        sdCheckpoint: comfyuiConfig.sdCheckpoint,
        qwenOllamaUrl: qwenEndpoint,
      });

      const imageBase64 = await adapter.editWithQwen(sourceImage, instruction.trim());

      if (!imageBase64) {
        setError('No image returned.');
        return;
      }

      const img: GeneratedImage = {
        id: makeGeneratedId(),
        imageBase64,
        prompt: `[Qwen edit] ${instruction.trim()}`,
        timestamp: Date.now(),
      };
      addGeneratedImage(img);
      setLastImageId(img.id);
      setResultImage(img.imageBase64);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setIsEditing(false);
    }
  }, [sourceImage, instruction, comfyuiConfig, qwenEndpoint, addGeneratedImage]);

  const handleAddToNode = useCallback(() => {
    if (!lastImageId || !selectedNodeForImage) return;
    assignImageToNode(lastImageId, selectedNodeForImage);
  }, [lastImageId, selectedNodeForImage, assignImageToNode]);

  const inputStyle = {
    backgroundColor: 'var(--game-bg-elevated)',
    color: 'var(--game-text-primary)',
    border: '1px solid var(--game-border)',
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {!sourceImage ? (
        <div
          className="rounded-lg p-6 text-center text-xs cursor-pointer"
          style={{ border: '2px dashed var(--game-border)', color: 'var(--game-text-muted)', backgroundColor: 'var(--game-bg-elevated)' }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => document.getElementById('qwen-edit-file-input')?.click()}
        >
          Drop source image or click to browse
          <input id="qwen-edit-file-input" type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
        </div>
      ) : (
        <div>
          <img src={sourceImage} alt="Source" className="w-full rounded mb-1" style={{ border: '1px solid var(--game-border)' }} />
          <button className="text-[10px] px-2 py-1 rounded" style={{ backgroundColor: 'var(--game-bg-elevated)', color: 'var(--game-text-muted)' }} onClick={() => setSourceImage(null)}>
            Change image
          </button>
        </div>
      )}

      <div>
        <label className="block text-xs mb-1" style={{ color: 'var(--game-text-secondary)' }}>
          Edit Instruction
        </label>
        <textarea
          className="w-full px-2 py-1.5 text-xs rounded resize-y"
          style={{ ...inputStyle, minHeight: 60 }}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="e.g. 'Make it rain' or 'Add a dragon in the background'"
          disabled={isEditing}
        />
        <p className="text-[10px] mt-0.5" style={{ color: 'var(--game-text-muted)' }}>
          Qwen analyses the image and builds a prompt for Flux1-dev.
        </p>
      </div>

      <button
        className="w-full px-3 py-2 text-xs rounded font-semibold transition-colors"
        style={{ backgroundColor: isEditing ? 'var(--game-bg-elevated)' : '#8b5cf6', color: isEditing ? 'var(--game-text-muted)' : 'white' }}
        onClick={() => void handleEdit()}
        disabled={isEditing}
      >
        {isEditing ? 'Editing with Qwen…' : 'Edit with Qwen'}
      </button>

      {error && (
        <div className="text-xs px-3 py-2 rounded" style={{ backgroundColor: 'var(--game-error)22', color: 'var(--game-error)' }}>{error}</div>
      )}

      {resultImage && (
        <div className="flex flex-col gap-2">
          <img src={resultImage} alt="Qwen result" className="w-full rounded" style={{ border: '1px solid var(--game-border)' }} />
          {selectedNodeForImage && lastImageId && (
            <button
              className="w-full px-3 py-1.5 text-xs rounded font-medium"
              style={{ backgroundColor: 'var(--game-success, #22c55e)', color: 'white' }}
              onClick={handleAddToNode}
            >
              Add to Node
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Root Panel ───────────────────────────────────────────────────────────────

export function ImageGenPanel(): JSX.Element | null {
  const isOpen = useStore((s) => s.imageGenPanelOpen);
  const closeImageGen = useStore((s) => s.closeImageGen);
  const [activeTab, setActiveTab] = useState<Tab>('generate');

  if (!isOpen) return null;

  const tabs: { id: Tab; label: string }[] = [
    { id: 'generate', label: 'Generate' },
    { id: 'gen-edit', label: 'Gen Edit' },
    { id: 'qwen-edit', label: 'Qwen Edit' },
  ];

  const panel = (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}>
      <div
        className="flex flex-col rounded-xl shadow-2xl overflow-hidden"
        style={{
          width: 480,
          maxHeight: '90vh',
          backgroundColor: 'var(--game-bg-surface)',
          border: '1px solid var(--game-border)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0" style={{ borderColor: 'var(--game-border)' }}>
          <span className="font-semibold text-sm" style={{ color: 'var(--game-text-primary)' }}>
            Image Generation
          </span>
          <button
            className="text-sm w-6 h-6 flex items-center justify-center rounded hover:opacity-70"
            style={{ color: 'var(--game-text-muted)' }}
            onClick={closeImageGen}
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b flex-shrink-0" style={{ borderColor: 'var(--game-border)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className="flex-1 py-2 text-xs font-medium transition-colors"
              style={{
                color: activeTab === tab.id ? 'var(--game-accent)' : 'var(--game-text-muted)',
                borderBottom: activeTab === tab.id ? '2px solid var(--game-accent)' : '2px solid transparent',
                backgroundColor: 'transparent',
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'generate' && <GenerateTab />}
          {activeTab === 'gen-edit' && <GenEditTab />}
          {activeTab === 'qwen-edit' && <QwenEditTab />}
        </div>
      </div>
    </div>
  );

  return createPortal(panel, document.body);
}
