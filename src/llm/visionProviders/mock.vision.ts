/**
 * Mock vision provider for testing and development.
 * Returns canned captions and tags based on mock heuristics.
 */

import type { VisionPort, VisionRequest, VisionResponse } from '@/core/ports/VisionPort';

export const mockVisionProvider: VisionPort = {
  id: 'mock-vision',
  name: 'Mock Vision (Testing)',

  async healthCheck(): Promise<boolean> {
    return true;
  },

  async describe(request: VisionRequest): Promise<VisionResponse> {
    // Simulate processing delay
    await new Promise((r) => setTimeout(r, 300));

    // Generate a plausible mock caption based on the prompt
    const isEntityPrompt = request.prompt.toLowerCase().includes('entity') ||
      request.prompt.toLowerCase().includes('character') ||
      request.prompt.toLowerCase().includes('npc');

    const isLocationPrompt = request.prompt.toLowerCase().includes('location') ||
      request.prompt.toLowerCase().includes('environment') ||
      request.prompt.toLowerCase().includes('scene');

    let caption: string;
    let tags: string[];

    if (isEntityPrompt) {
      caption = 'A weathered warrior with piercing blue eyes, wearing layered leather armor with brass buckles. Their expression suggests years of hard-won wisdom. A faded scar runs across their left cheek.';
      tags = ['warrior', 'character', 'leather armor', 'scar', 'blue eyes', 'portrait', 'fantasy'];
    } else if (isLocationPrompt) {
      caption = 'A misty forest clearing with ancient stone ruins partially reclaimed by moss and ivy. Shafts of golden light pierce the canopy, illuminating a crumbling stone altar at the center.';
      tags = ['forest', 'ruins', 'stone', 'moss', 'clearing', 'altar', 'atmospheric', 'fantasy'];
    } else {
      caption = 'A richly detailed fantasy illustration showing vibrant colors and intricate design work. The composition suggests narrative depth and world-building potential.';
      tags = ['fantasy', 'illustration', 'detailed', 'colorful', 'narrative'];
    }

    return {
      text: JSON.stringify({ caption, tags }),
      model: 'mock-vision-v1',
    };
  },
};
