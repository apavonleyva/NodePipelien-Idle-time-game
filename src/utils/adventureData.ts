/**
 * Client-side utilities for saving/loading adventure data via the dev server API.
 */

import type { PipelineContextData } from '@/types/pipeline'

export interface AdventureFile {
  name: string
  size: number
  modified: number
}

export interface AdventureData {
  version: string
  savedAt: number
  worldName: string
  prompt: string
  context: PipelineContextData
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 60)
}

export function buildAdventureData(context: PipelineContextData): AdventureData {
  return {
    version: '1.0',
    savedAt: Date.now(),
    worldName: context.worldConcept?.name ?? 'Unknown World',
    prompt: context.prompt,
    context,
  }
}

export async function saveAdventureToServer(context: PipelineContextData, customFilename?: string): Promise<string> {
  const data = buildAdventureData(context)
  const worldSlug = sanitizeFilename(data.worldName)
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19)
  const filename = customFilename ?? `${worldSlug}_${timestamp}.json`

  const res = await fetch('/api/adventure/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content: data }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error ?? 'Failed to save')
  }

  return filename
}

export async function listAdventureFiles(): Promise<AdventureFile[]> {
  const res = await fetch('/api/adventure/list')
  if (!res.ok) throw new Error('Failed to list adventure files')
  return res.json()
}

export async function loadAdventureFromServer(filename: string): Promise<AdventureData> {
  const res = await fetch(`/api/adventure/load?file=${encodeURIComponent(filename)}`)
  if (!res.ok) throw new Error('Failed to load adventure file')
  return res.json()
}

export function exportAdventureAsDownload(context: PipelineContextData): void {
  const data = buildAdventureData(context)
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const worldSlug = sanitizeFilename(data.worldName)
  a.download = `${worldSlug}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importAdventureFromFile(): Promise<AdventureData> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) { reject(new Error('No file selected')); return }
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result as string) as AdventureData
          if (!data.context || !data.version) {
            reject(new Error('Invalid adventure data file'))
            return
          }
          resolve(data)
        } catch { reject(new Error('Failed to parse JSON')) }
      }
      reader.readAsText(file)
    }
    input.click()
  })
}
