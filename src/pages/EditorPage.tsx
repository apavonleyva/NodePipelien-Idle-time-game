import { TopBar } from '@/components/layout/TopBar';
import { ChatPanel } from '@/components/layout/ChatPanel';
import { NodeCanvas } from '@/components/canvas/NodeCanvas';
import { InspectorPanel } from '@/components/layout/InspectorPanel';
import { ThreeOptionPicker } from '@/components/picker/ThreeOptionPicker';
import { WizardRoot } from '@/components/wizard/WizardRoot';

export default function EditorPage(): JSX.Element {
  return (
    <div className="flex flex-col h-screen">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <ChatPanel />
        <NodeCanvas />
        <InspectorPanel />
      </div>
      <ThreeOptionPicker />
      <WizardRoot />
    </div>
  );
}
