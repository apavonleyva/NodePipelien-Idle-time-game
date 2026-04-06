/**
 * PromptStep — first wizard step. User enters their adventure concept.
 */

import { useState } from 'react';
import { useStore } from '@/store';

export function PromptStep(): JSX.Element {
  const wizardData = useStore((s) => s.wizardData);
  const setWizardStepData = useStore((s) => s.setWizardStepData);
  const [prompt, setPrompt] = useState(wizardData.prompt?.userPrompt ?? '');

  const handleChange = (value: string) => {
    setPrompt(value);
    setWizardStepData('prompt', { userPrompt: value });
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--game-text-primary)' }}>
          What kind of adventure do you want to create?
        </h3>
        <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
          Describe the setting, tone, and concept. The more detail you give, the better the
          generated content will match your vision.
        </p>
      </div>

      <textarea
        className="w-full rounded-lg p-4 text-sm resize-none focus:outline-none"
        style={{
          backgroundColor: 'var(--game-bg-elevated)',
          color: 'var(--game-text-primary)',
          border: '1px solid var(--game-border)',
          minHeight: '160px',
        }}
        placeholder="A tide-cursed fishing village where the lighthouse keeper vanished three moons ago. The sea grows angrier each night, and strange glowing creatures wash ashore..."
        value={prompt}
        onChange={(e) => handleChange(e.target.value)}
        autoFocus
      />

      <div className="flex gap-2 flex-wrap">
        {['Dark fantasy', 'Cozy village sim', 'Sci-fi frontier', 'Political intrigue', 'Monster hunting'].map((hint) => (
          <button
            key={hint}
            className="px-3 py-1.5 text-xs rounded-full transition-colors"
            style={{
              backgroundColor: 'var(--game-bg-elevated)',
              color: 'var(--game-text-secondary)',
              border: '1px solid var(--game-border)',
            }}
            onClick={() => handleChange(prompt ? `${prompt} ${hint.toLowerCase()} theme.` : hint)}
          >
            {hint}
          </button>
        ))}
      </div>

      <p className="text-xs" style={{ color: 'var(--game-text-muted)' }}>
        {prompt.trim().length > 0
          ? `${prompt.trim().length} characters — ready to proceed`
          : 'Enter a prompt to continue'}
      </p>
    </div>
  );
}
