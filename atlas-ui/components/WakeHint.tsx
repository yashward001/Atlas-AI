interface WakeHintProps {
  visible: boolean;
}

export function WakeHint({ visible }: WakeHintProps) {
  if (!visible) return null;

  return (
    <p className="text-center text-sm text-atlas-muted">
      Press Ctrl/⌘ + Space or say 'Atlas'
    </p>
  );
}
