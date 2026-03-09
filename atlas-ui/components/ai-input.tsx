"use client";

import { useEffect, useRef } from "react";

interface MorphPanelProps {
  isOpen: boolean;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onOpen: () => void;
  onClose: () => void;
  onSubmit: () => void;
  disabled?: boolean;
}

export function MorphPanel({
  isOpen,
  value,
  placeholder = "Ask Atlas...",
  onChange,
  onOpen,
  onClose,
  onSubmit,
  disabled = false
}: MorphPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!panelRef.current) return;
      if (panelRef.current.contains(event.target as Node)) return;
      onClose();
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isOpen, onClose]);

  return (
    <div
      ref={panelRef}
      className={`w-full max-w-2xl rounded-2xl border border-white/20 bg-slate-900/70 p-2 shadow-2xl backdrop-blur-xl transition-all duration-300 ${
        isOpen ? "scale-100 opacity-100" : "scale-[0.98] opacity-95"
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/80 transition hover:border-white/35"
          onClick={isOpen ? onClose : onOpen}
          type="button"
        >
          {isOpen ? "Close" : "Ask AI"}
        </button>
        <input
          className="w-full rounded-xl border border-transparent bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-white/45 focus:border-white/30 disabled:opacity-60"
          disabled={disabled}
          onChange={(event) => {
            if (!isOpen) onOpen();
            onChange(event.target.value);
          }}
          onFocus={() => {
            if (!isOpen) onOpen();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmit();
            }
          }}
          placeholder={placeholder}
          value={value}
        />
      </div>
    </div>
  );
}
