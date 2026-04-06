import { describe, it, expect } from 'vitest';
import { mockVisionProvider } from '@/llm/visionProviders/mock.vision';

describe('mockVisionProvider', () => {
  it('has correct id and name', () => {
    expect(mockVisionProvider.id).toBe('mock-vision');
    expect(mockVisionProvider.name).toBe('Mock Vision (Testing)');
  });

  it('health check returns true', async () => {
    const result = await mockVisionProvider.healthCheck();
    expect(result).toBe(true);
  });

  it('returns entity-style caption for entity prompts', async () => {
    const response = await mockVisionProvider.describe({
      imageBase64: 'dGVzdA==',
      mimeType: 'image/png',
      prompt: 'Describe this character entity for an RPG game.',
    });

    expect(response.model).toBe('mock-vision-v1');
    const parsed = JSON.parse(response.text) as { caption: string; tags: string[] };
    expect(parsed.caption).toContain('warrior');
    expect(parsed.tags).toContain('character');
  });

  it('returns location-style caption for location prompts', async () => {
    const response = await mockVisionProvider.describe({
      imageBase64: 'dGVzdA==',
      mimeType: 'image/png',
      prompt: 'Describe this location environment for an RPG game.',
    });

    const parsed = JSON.parse(response.text) as { caption: string; tags: string[] };
    expect(parsed.caption).toContain('forest');
    expect(parsed.tags).toContain('ruins');
  });

  it('returns generic caption for unspecific prompts', async () => {
    const response = await mockVisionProvider.describe({
      imageBase64: 'dGVzdA==',
      mimeType: 'image/png',
      prompt: 'What do you see?',
    });

    const parsed = JSON.parse(response.text) as { caption: string; tags: string[] };
    expect(parsed.caption).toBeTruthy();
    expect(parsed.tags.length).toBeGreaterThan(0);
  });
});
