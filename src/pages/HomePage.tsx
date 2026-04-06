import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store';

export default function HomePage(): JSX.Element {
  const navigate = useNavigate();
  const openWizard = useStore((s) => s.openWizard);
  const resetWizard = useStore((s) => s.resetWizard);

  const handleNewAdventure = () => {
    resetWizard();
    openWizard();
    navigate('/editor');
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8"
      style={{ backgroundColor: 'var(--game-bg-base)' }}>
      <h1 className="text-4xl font-bold mb-2" style={{ color: 'var(--game-accent)' }}>
        Idle Creator
      </h1>
      <p className="text-lg mb-8" style={{ color: 'var(--game-text-secondary)' }}>
        Node-based interactive story editor
      </p>

      <div className="flex gap-4">
        <button
          onClick={handleNewAdventure}
          className="px-6 py-3 rounded-lg text-lg font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--game-accent)',
            color: 'var(--game-bg-base)',
          }}
        >
          New Adventure
        </button>
        <button
          onClick={() => navigate('/editor')}
          className="px-6 py-3 rounded-lg text-lg font-semibold transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--game-bg-elevated)',
            color: 'var(--game-text-primary)',
            border: '1px solid var(--game-border)',
          }}
        >
          Open Existing
        </button>
      </div>

      <div className="mt-12 max-w-md text-center">
        <p className="text-sm" style={{ color: 'var(--game-text-muted)' }}>
          Create stories with the help of a local LLM. Design narrative graphs, NPC dialog trees,
          quests, and world lore — then export directly to the Idle Game Data Editor.
        </p>
      </div>
    </div>
  );
}
