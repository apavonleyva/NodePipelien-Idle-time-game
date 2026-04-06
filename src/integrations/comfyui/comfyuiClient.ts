/**
 * ComfyUI HTTP + WebSocket client.
 * Matches the pattern from the ComfyUI websockets_api_example:
 *   open WS → queue prompt → stream events → resolve with output image filenames.
 */

export interface ComfyUIConfig {
  url: string; // e.g. "http://127.0.0.1:8188"
}

export interface QueuePromptResult {
  promptId: string;
}

/** Shape of a single output image reference from ComfyUI. */
export interface ComfyImageRef {
  filename: string;
  subfolder: string;
  type: string;
}

/** Progress event from the WebSocket stream. */
export interface ComfyProgressEvent {
  value: number;
  max: number;
}

/** Resolved result after generation completes. */
export interface ComfyGenerateResult {
  /** Output image references from the SaveImage node. */
  images: ComfyImageRef[];
}

/** Raw WebSocket message from ComfyUI. */
interface ComfyWSMessage {
  type: string;
  data: Record<string, unknown>;
}

export class ComfyUIClient {
  private readonly baseUrl: string;
  private readonly wsUrl: string;

  constructor(config: ComfyUIConfig) {
    // Strip trailing slash
    this.baseUrl = config.url.replace(/\/$/, '');
    // Convert http(s):// → ws(s)://
    this.wsUrl = this.baseUrl.replace(/^http/, 'ws');
  }

  /** POST a workflow to /prompt and return its promptId. */
  async queuePrompt(workflow: Record<string, unknown>, clientId: string): Promise<QueuePromptResult> {
    const response = await fetch(`${this.baseUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: workflow, client_id: clientId }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`ComfyUI queuePrompt failed (${response.status}): ${text}`);
    }

    const json = await response.json() as { prompt_id: string };
    return { promptId: json.prompt_id };
  }

  /** GET /view to fetch a generated image as a base64 data URL. */
  async getImage(filename: string, subfolder: string, type: string): Promise<string> {
    const params = new URLSearchParams({ filename, subfolder, type });
    const response = await fetch(`${this.baseUrl}/view?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`ComfyUI getImage failed (${response.status}): ${filename}`);
    }

    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read image blob'));
      reader.readAsDataURL(blob);
    });
  }

  /**
   * POST /upload/image to upload a base64-encoded image.
   * Returns the filename ComfyUI assigned to it.
   */
  async uploadImage(imageBase64: string, filename: string): Promise<string> {
    // Strip the data URL prefix if present
    const base64Data = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const byteString = atob(base64Data);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      bytes[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'image/png' });

    const form = new FormData();
    form.append('image', blob, filename);
    form.append('overwrite', 'true');

    const response = await fetch(`${this.baseUrl}/upload/image`, {
      method: 'POST',
      body: form,
    });

    if (!response.ok) {
      throw new Error(`ComfyUI uploadImage failed (${response.status})`);
    }

    const json = await response.json() as { name: string };
    return json.name;
  }

  /** Ping /system_stats to verify ComfyUI is reachable. */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/system_stats`, { signal: AbortSignal.timeout(5000) });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Open a WebSocket connection and stream progress events for a prompt.
   * Resolves when the prompt's last node emits "executed" with output images.
   */
  connectProgress(
    clientId: string,
    promptId: string,
    onProgress: (event: ComfyProgressEvent) => void,
    onComplete: (result: ComfyGenerateResult) => void,
    onError: (err: Error) => void,
  ): () => void {
    const ws = new WebSocket(`${this.wsUrl}/ws?clientId=${clientId}`);
    let closed = false;

    const close = (): void => {
      if (!closed) {
        closed = true;
        ws.close();
      }
    };

    ws.addEventListener('message', (event: MessageEvent) => {
      let msg: ComfyWSMessage;
      try {
        msg = JSON.parse(event.data as string) as ComfyWSMessage;
      } catch {
        return; // binary frame (image preview) — ignore
      }

      const data = msg.data;
      // Only handle events belonging to our prompt
      if (data['prompt_id'] !== undefined && data['prompt_id'] !== promptId) return;

      switch (msg.type) {
        case 'progress': {
          onProgress({
            value: data['value'] as number,
            max: data['max'] as number,
          });
          break;
        }
        case 'executed': {
          // The executed event carries output images from the SaveImage node
          const output = data['output'] as Record<string, unknown> | undefined;
          if (output?.['images']) {
            onComplete({ images: output['images'] as ComfyImageRef[] });
            close();
          }
          break;
        }
        case 'execution_error': {
          onError(new Error(String(data['exception_message'] ?? 'ComfyUI execution error')));
          close();
          break;
        }
        default:
          break;
      }
    });

    ws.addEventListener('error', () => {
      onError(new Error('ComfyUI WebSocket connection error'));
      close();
    });

    ws.addEventListener('close', (event: CloseEvent) => {
      if (!closed && !event.wasClean) {
        onError(new Error(`ComfyUI WebSocket closed unexpectedly (code ${event.code})`));
      }
    });

    return close;
  }

  /**
   * High-level: queue a workflow and stream progress until images are produced.
   * Returns base64 data URLs of all output images.
   */
  async generate(
    workflow: Record<string, unknown>,
    onProgress?: (pct: number) => void,
  ): Promise<string[]> {
    const clientId = crypto.randomUUID();
    const { promptId } = await this.queuePrompt(workflow, clientId);

    return new Promise<string[]>((resolve, reject) => {
      const close = this.connectProgress(
        clientId,
        promptId,
        (evt) => {
          const pct = evt.max > 0 ? Math.round((evt.value / evt.max) * 100) : 0;
          onProgress?.(pct);
        },
        async (result) => {
          close();
          try {
            const images = await Promise.all(
              result.images.map((ref) => this.getImage(ref.filename, ref.subfolder, ref.type)),
            );
            resolve(images);
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        },
        (err) => {
          close();
          reject(err);
        },
      );
    });
  }
}

/** Singleton client — lazily re-created when URL changes. */
let _client: ComfyUIClient | null = null;
let _clientUrl = '';

export function getComfyUIClient(url: string): ComfyUIClient {
  if (!_client || _clientUrl !== url) {
    _client = new ComfyUIClient({ url });
    _clientUrl = url;
  }
  return _client;
}
