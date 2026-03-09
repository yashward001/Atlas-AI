interface AILoaderProps {
  visible: boolean;
  label?: string;
}

export function AILoader({ visible, label = "Generating" }: AILoaderProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-md">
      <div className="rounded-2xl border border-white/15 bg-white/10 px-8 py-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/20 border-t-white" />
        <p className="text-sm uppercase tracking-[0.2em] text-white/80">{label}</p>
      </div>
    </div>
  );
}
