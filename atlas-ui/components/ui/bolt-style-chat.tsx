"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Paperclip, ChevronDown, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BoltStyleChatProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onMicClick?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  showMicButton?: boolean;
  submitLabel?: string;
}

const models = ["Atlas Core", "Atlas Reasoning", "Atlas Fast"];
const attachmentOptions = ["Attach File", "Use Clipboard", "Take Screenshot"];

export function BoltStyleChat({
  value,
  onChange,
  onSubmit,
  onMicClick,
  disabled = false,
  autoFocus = false,
  placeholder = "Ask Atlas to do something...",
  showMicButton = false,
  submitLabel = "Build now"
}: BoltStyleChatProps) {
  const [model, setModel] = useState(models[0]);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isSubmitDisabled = useMemo(() => disabled || value.trim().length === 0, [disabled, value]);

  useEffect(() => {
    if (!autoFocus || !textareaRef.current) return;
    textareaRef.current.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    const nextHeight = Math.min(textareaRef.current.scrollHeight, 180);
    textareaRef.current.style.height = `${nextHeight}px`;
  }, [value]);

  return (
    <form
      className="relative w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] p-2 backdrop-blur-xl"
      onSubmit={(event) => {
        event.preventDefault();
        if (isSubmitDisabled) return;
        onSubmit();
      }}
    >
      <div className="mb-2 flex items-center gap-2 px-1">
        <div className="relative">
          <button
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-black/20 px-2 text-xs text-[var(--text-secondary)]"
            onClick={() => setShowModelMenu((prev) => !prev)}
            type="button"
          >
            {model}
            <ChevronDown size={14} />
          </button>
          {showModelMenu ? (
            <div className="absolute left-0 top-10 z-20 min-w-40 rounded-lg border border-[var(--border-subtle)] bg-[#0d1220] p-1 shadow-xl">
              {models.map((item) => (
                <button
                  key={item}
                  className="w-full rounded-md px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:bg-white/10"
                  onClick={() => {
                    setModel(item);
                    setShowModelMenu(false);
                  }}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-black/20 text-[var(--text-secondary)]"
            onClick={() => setShowAttachmentMenu((prev) => !prev)}
            type="button"
          >
            <Paperclip size={14} />
          </button>
          {showAttachmentMenu ? (
            <div className="absolute left-0 top-10 z-20 min-w-40 rounded-lg border border-[var(--border-subtle)] bg-[#0d1220] p-1 shadow-xl">
              {attachmentOptions.map((item) => (
                <button
                  key={item}
                  className="w-full rounded-md px-2 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:bg-white/10"
                  onClick={() => setShowAttachmentMenu(false)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          className="max-h-[180px] min-h-[44px] w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-black/15 px-3 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]/60"
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (!isSubmitDisabled) onSubmit();
            }
          }}
          placeholder={placeholder}
          value={value}
        />
        {showMicButton ? (
          <button
            aria-label="Start voice input"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-black/20 text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)]/60 hover:text-white"
            onClick={onMicClick}
            type="button"
          >
            <Mic size={16} />
          </button>
        ) : null}
        <Button
          className="h-11 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-secondary)]"
          disabled={isSubmitDisabled}
          type="submit"
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
