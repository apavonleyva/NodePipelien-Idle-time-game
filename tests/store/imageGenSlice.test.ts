/**
 * Tests for the ImageSlice portion of the Zustand store.
 * Uses the store directly (no React rendering needed) — Zustand 5 supports
 * getState() / setState() outside components.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { useStore } from '@/store'
import type { GeneratedImage } from '@/integrations/comfyui/types'

function makeImage(id: string): GeneratedImage {
  return {
    id,
    filename: `${id}.png`,
    subfolder: '',
    type: 'output',
    url: `blob:${id}`,
    prompt: `test prompt for ${id}`,
    createdAt: Date.now(),
  }
}

// Reset only the image-related slice before each test
beforeEach(() => {
  useStore.setState({
    images: [],
    imageGenPanelOpen: false,
    selectedNodeForImage: null,
    nodeImages: {},
    generationProgress: { status: 'idle' },
  })
})

// ─── addImage ─────────────────────────────────────────────────────────────────

describe('addImage', () => {
  it('prepends the image to the images array', () => {
    useStore.getState().addImage(makeImage('img1'))
    expect(useStore.getState().images).toHaveLength(1)
    expect(useStore.getState().images[0].id).toBe('img1')
  })

  it('prepends so the latest image is first', () => {
    useStore.getState().addImage(makeImage('img1'))
    useStore.getState().addImage(makeImage('img2'))
    expect(useStore.getState().images[0].id).toBe('img2')
  })

  it('preserves existing images', () => {
    useStore.getState().addImage(makeImage('img1'))
    useStore.getState().addImage(makeImage('img2'))
    expect(useStore.getState().images).toHaveLength(2)
  })
})

// ─── assignImageToNode ────────────────────────────────────────────────────────

describe('assignImageToNode', () => {
  it('stores the image url under the given node id in nodeImages', () => {
    useStore.getState().addImage(makeImage('img1'))
    useStore.getState().assignImageToNode('img1', 'node_faction')
    expect(useStore.getState().nodeImages['node_faction']).toBe('blob:img1')
  })

  it('updates the image entry with the nodeId', () => {
    useStore.getState().addImage(makeImage('img1'))
    useStore.getState().assignImageToNode('img1', 'node_npc')
    expect(useStore.getState().images[0].nodeId).toBe('node_npc')
  })

  it('is a no-op when image id does not exist', () => {
    useStore.getState().assignImageToNode('ghost', 'node_x')
    expect(Object.keys(useStore.getState().nodeImages)).toHaveLength(0)
  })
})

// ─── openImageGenPanel / closeImageGenPanel ───────────────────────────────────

describe('openImageGenPanel', () => {
  it('sets imageGenPanelOpen to true', () => {
    useStore.getState().openImageGenPanel('n1')
    expect(useStore.getState().imageGenPanelOpen).toBe(true)
  })

  it('stores the provided nodeId as selectedNodeForImage', () => {
    useStore.getState().openImageGenPanel('n_faction')
    expect(useStore.getState().selectedNodeForImage).toBe('n_faction')
  })

  it('accepts null nodeId (open without a specific node)', () => {
    useStore.getState().openImageGenPanel(null)
    expect(useStore.getState().imageGenPanelOpen).toBe(true)
    expect(useStore.getState().selectedNodeForImage).toBeNull()
  })
})

describe('closeImageGenPanel', () => {
  it('sets imageGenPanelOpen to false', () => {
    useStore.getState().openImageGenPanel('n1')
    useStore.getState().closeImageGenPanel()
    expect(useStore.getState().imageGenPanelOpen).toBe(false)
  })

  it('resets generationProgress to idle', () => {
    useStore.setState({ generationProgress: { status: 'running', step: 5 } })
    useStore.getState().closeImageGenPanel()
    expect(useStore.getState().generationProgress.status).toBe('idle')
    expect(useStore.getState().generationProgress.step).toBeUndefined()
  })
})
