import { describe, it, expect, vi } from 'vitest'
import { generateOptions, OptionSchema } from '@/llm/optionGenerator'
import type { LLMProvider, LLMRequest, LLMResponse } from '@/llm/types'

// ─── Mock provider factory ────────────────────────────────────────────────────

function makeMockProvider(responseText: string): LLMProvider {
  const response: LLMResponse = {
    content: responseText,
    model: 'mock-model',
    provider: 'ollama',
    durationMs: 10,
  }
  return {
    type: 'ollama',
    name: 'MockProvider',
    healthCheck: vi.fn().mockResolvedValue(true),
    listModels: vi.fn().mockResolvedValue(['mock-model']),
    generate: vi.fn().mockResolvedValue(response),
  }
}

const validOptionsJson = JSON.stringify([
  { label: 'Option A', description: 'First option',  data: { theme: 'fire'  } },
  { label: 'Option B', description: 'Second option', data: { theme: 'water' } },
  { label: 'Option C', description: 'Third option',  data: { theme: 'earth' } },
])

// ─── Happy path ───────────────────────────────────────────────────────────────

describe('generateOptions — mock provider returns 3 valid options', () => {
  it('returns exactly 3 options', async () => {
    const provider = makeMockProvider(validOptionsJson)
    const request: LLMRequest = { system: 'sys', prompt: 'Generate 3 options' }
    const options = await generateOptions(provider, request, 3)
    expect(options).toHaveLength(3)
  })

  it('each option passes OptionSchema validation', async () => {
    const provider = makeMockProvider(validOptionsJson)
    const options = await generateOptions(provider, { system: '', prompt: '' })
    for (const opt of options) {
      expect(OptionSchema.safeParse(opt).success).toBe(true)
    }
  })

  it('option labels match the provider response', async () => {
    const provider = makeMockProvider(validOptionsJson)
    const options = await generateOptions(provider, { system: '', prompt: '' })
    expect(options.map(o => o.label)).toEqual(['Option A', 'Option B', 'Option C'])
  })

  it('calls provider.generate exactly once', async () => {
    const provider = makeMockProvider(validOptionsJson)
    await generateOptions(provider, { system: '', prompt: 'test' })
    expect(provider.generate).toHaveBeenCalledTimes(1)
  })

  it('respects the count parameter (returns at most count options)', async () => {
    const provider = makeMockProvider(validOptionsJson)
    const options = await generateOptions(provider, { system: '', prompt: '' }, 2)
    expect(options).toHaveLength(2)
  })
})

// ─── Repair pass ─────────────────────────────────────────────────────────────

describe('generateOptions — Zod repair pass fixes minor schema violations', () => {
  it('repairs an option using "name" instead of "label"', async () => {
    const brokenJson = JSON.stringify([
      { name: 'Option A', description: 'A desc', data: {} },
    ])
    const provider = makeMockProvider(brokenJson)
    const options = await generateOptions(provider, { system: '', prompt: '' }, 3)
    expect(options).toHaveLength(1)
    expect(options[0].label).toBe('Option A')
  })

  it('repairs an option with missing description', async () => {
    const brokenJson = JSON.stringify([
      { label: 'Option A', data: {} }, // no description field
    ])
    const provider = makeMockProvider(brokenJson)
    const options = await generateOptions(provider, { system: '', prompt: '' }, 3)
    expect(options).toHaveLength(1)
    expect(options[0].label).toBe('Option A')
    expect(typeof options[0].description).toBe('string')
  })

  it('handles LLM response with leading text before the JSON array', async () => {
    const messyResponse = `Here are your options:\n${validOptionsJson}\nEnjoy!`
    const provider = makeMockProvider(messyResponse)
    const options = await generateOptions(provider, { system: '', prompt: '' }, 3)
    expect(options).toHaveLength(3)
  })
})

// ─── Error handling ───────────────────────────────────────────────────────────

describe('generateOptions — error handling', () => {
  it('throws when response cannot be parsed at all', async () => {
    const provider = makeMockProvider('This is not JSON at all.')
    await expect(generateOptions(provider, { system: '', prompt: '' })).rejects.toThrow()
  })
})
