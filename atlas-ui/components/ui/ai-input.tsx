"use client";

import { useEffect, useRef } from "react";

interface AtlasAIInputProps {
  isOpen: boolean;
  value: string;
  onChange: (value: string) => void;
  onOpen: () => void;
  onClose: () => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export function AtlasAIInput({
  isOpen,
  value,
  onChange,
  onOpen,
  onClose,
  onSubmit,
  disabled = false,
  placeholder = "Type a quick command..."
}: AtlasAIInputProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current) return;
      if (rootRef.current.contains(event.target as Node)) return;
      onClose();
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [isOpen, onClose]);

  return (
    <div
      ref={rootRef}
      className={`w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] p-2 backdrop-blur-xl transition-all duration-300 ${
        isOpen ? "scale-100 opacity-100" : "scale-[0.985] opacity-90"
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          className="rounded-xl border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-xs text-[var(--text-secondary)]"
          onClick={isOpen ? onClose : onOpen}
          type="button"
        >
          {isOpen ? "Close" : "Type"}
        </button>
        <input
          className="w-full rounded-xl border border-transparent bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]/60"
          disabled={disabled}
          onChange={(event) => {
            if (!isOpen) onOpen();
            onChange(event.target.value);
          }}
          onFocus={() => {
            if (!isOpen) onOpen();
          }}
          onKeyDown={(event) => {
            const submitCombo = (event.metaKey || event.ctrlKey) && event.key === "Enter";
            if (submitCombo || event.key === "Enter") {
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

