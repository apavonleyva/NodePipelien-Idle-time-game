/**
 * ComfyUIClient — HTTP + WebSocket client for a local ComfyUI server.
 *
 * Matches the pattern from the ComfyUI websockets_api_example.py:
 *   1. Connect WebSocket with clientId
 *   2. Queue prompt via HTTP POST /prompt
 *   3. Receive progress events over WebSocket
 *   4. On "executed" event, retrieve image blobs via HTTP GET /view
 */

import type {
  ComfyUIConfig,
  ComfyUIImageOutput,
  GenerationProgress,
  QueuePromptResponse,
  WSMessage,
} from './types'

export class ComfyUIClient {
  readonly baseUrl: string

  constructor(configOrUrl: ComfyUIConfig | string) {
    const raw = typeof configOrUrl === 'string' ? configOrUrl : configOrUrl.baseUrl
    this.baseUrl = raw.replace(/\/$/, '')
  }

  // ─── HTTP ───────────────────────────────────────────────────────────────────

  /** POST /prompt — queue a workflow for execution */
  async queuePrompt(
    workflow: Record<string, unknown>,
    clientId = '',
  ): Promise<QueuePromptResponse> {
    const body = JSON.stringify({ prompt: workflow, client_id: clientId })
    const resp = await fetch(`${this.baseUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`ComfyUI queuePrompt failed (${resp.status}): ${text}`)
    }
    return (await resp.json()) as QueuePromptResponse
  }

  /** GET /view — download a single output image as a Blob */
  async getImage(filename: string, subfolder: string, type: string): Promise<Blob> {
    const params = new URLSearchParams({ filename, subfolder, type })
    const resp = await fetch(`${this.baseUrl}/view?${params}`)
    if (!resp.ok) throw new Error(`ComfyUI getImage failed (${resp.status})`)
    return resp.blob()
  }

  /** POST /upload/image — upload an image file for use in workflows */
  async uploadImage(blob: Blob, filename: string, subfolder = ''): Promise<string> {
    const form = new FormData()
    form.append('image', blob, filename)
    form.append('overwrite', 'true')
    if (subfolder) form.append('subfolder', subfolder)
    const resp = await fetch(`${this.baseUrl}/upload/image`, { method: 'POST', body: form })
    if (!resp.ok) throw new Error(`ComfyUI uploadImage failed (${resp.status})`)
    const data = (await resp.json()) as { name: string; subfolder: string; type: string }
    return data.name
  }

  // ─── WebSocket ──────────────────────────────────────────────────────────────

  /**
   * connectProgress — open a WebSocket connection to receive execution events.
   *
   * Caller is responsible for calling queuePrompt(workflow, clientId) after
   * receiving the first open event, or use the higher-level `generate()` method.
   *
   * Events handled:
   *   - execution_start → status = running
   *   - executing       → currentNode update
   *   - progress        → step / totalSteps update
   *   - executed        → onComplete called with image outputs
   *   - execution_error → onError called
   */
  connectProgress(
    clientId: string,
    onProgress: (p: GenerationProgress) => void,
    onComplete: (images: ComfyUIImageOutput[]) => void,
    onError?: (err: string) => void,
  ): WebSocket {
    const wsUrl = this.baseUrl
      .replace(/^https:\/\//, 'wss://')
      .replace(/^http:\/\//, 'ws://')
      + `/ws?clientId=${encodeURIComponent(clientId)}`

    const ws = new WebSocket(wsUrl)

    ws.onmessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return // binary = latent preview, skip

      let msg: WSMessage
      try {
        msg = JSON.parse(event.data) as WSMessage
      } catch {
        return
      }

      const { type, data } = msg

      if (type === 'execution_start') {
        onProgress({ status: 'running', promptId: data.prompt_id })
      } else if (type === 'executing') {
        if (data.node != null) {
          onProgress({ status: 'running', currentNode: data.node, promptId: data.prompt_id })
        }
      } else if (type === 'progress') {
        onProgress({
          status: 'running',
          step: data.value,
          totalSteps: data.max,
          promptId: data.prompt_id,
        })
      } else if (type === 'executed') {
        const images = data.output?.images ?? []
        if (images.length > 0) {
          onComplete(images)
        }
      } else if (type === 'execution_error') {
        onError?.(data.exception_message ?? 'Execution error')
      }
    }

    ws.onerror = () => onError?.('WebSocket connection to ComfyUI failed')

    return ws
  }

  // ─── High-level ─────────────────────────────────────────────────────────────

  /**
   * generate — convenience wrapper that:
   *   1. Generates a clientId
   *   2. Opens a WebSocket
   *   3. On open, queues the prompt
   *   4. Streams progress via onProgress
   *   5. Resolves with ComfyUIImageOutput[] when execution completes
   *   6. Downloads blobs and returns object URLs via getImageUrls()
   */
  generate(
    workflow: Record<string, unknown>,
    onProgress?: (p: GenerationProgress) => void,
  ): Promise<ComfyUIImageOutput[]> {
    return new Promise((resolve, reject) => {
      const clientId = crypto.randomUUID()

      const wsUrl = this.baseUrl
        .replace(/^https:\/\//, 'wss://')
        .replace(/^http:\/\//, 'ws://')
        + `/ws?clientId=${encodeURIComponent(clientId)}`

      const ws = new WebSocket(wsUrl)
      let settled = false

      const settle = (fn: () => void) => {
        if (settled) return
        settled = true
        ws.close()
        fn()
      }

      ws.onopen = () => {
        this.queuePrompt(workflow, clientId)
          .then(resp => onProgress?.({ status: 'queued', promptId: resp.prompt_id }))
          .catch(err => settle(() => reject(err)))
      }

      ws.onmessage = (event: MessageEvent) => {
        if (typeof event.data !== 'string') return

        let msg: WSMessage
        try {
          msg = JSON.parse(event.data) as WSMessage
        } catch {
          return
        }

        const { type, data } = msg

        if (type === 'execution_start') {
          onProgress?.({ status: 'running', promptId: data.prompt_id })
        } else if (type === 'executing') {
          if (data.node != null) {
            onProgress?.({ status: 'running', currentNode: data.node, promptId: data.prompt_id })
          }
        } else if (type === 'progress') {
          onProgress?.({
            status: 'running',
            step: data.value,
            totalSteps: data.max,
            promptId: data.prompt_id,
          })
        } else if (type === 'executed') {
          const images = data.output?.images ?? []
          if (images.length > 0) {
            settle(() => resolve(images))
          }
        } else if (type === 'execution_error') {
          settle(() => reject(new Error(data.exception_message ?? 'Execution error')))
        }
      }

      ws.onerror = () => settle(() => reject(new Error('WebSocket connection to ComfyUI failed')))
      ws.onclose = (ev) => {
        if (!settled && !ev.wasClean) {
          settle(() => reject(new Error('WebSocket closed unexpectedly')))
        }
      }
    })
  }

  /** Download all image outputs and return as object URLs */
  async getImageObjectUrls(outputs: ComfyUIImageOutput[]): Promise<string[]> {
    const urls: string[] = []
    for (const img of outputs) {
      const blob = await this.getImage(img.filename, img.subfolder, img.type)
      urls.push(URL.createObjectURL(blob))
    }
    return urls
  }
}
