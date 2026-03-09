"use client";

import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

type MenuOption = "Auto" | "Max" | "Search" | "Plan";

interface RippleEffect {
  x: number;
  y: number;
  id: number;
}

interface Position {
  x: number;
  y: number;
}

interface ChatInputProps {
  className?: string;
  placeholder?: string;
  onSubmit?: (value: string) => void;
  value?: string;
  onValueChange?: (value: string) => void;
  autoFocus?: boolean;
  floating?: boolean;
  disabled?: boolean;
  glowIntensity?: number;
  expandOnFocus?: boolean;
  animationDuration?: number;
  textColor?: string;
  backgroundOpacity?: number;
  showEffects?: boolean;
  menuOptions?: MenuOption[];
}

interface InputAreaProps {
  value: string;
  setValue: (value: string) => void;
  placeholder: string;
  handleKeyDown: (e: React.KeyboardEvent) => void;
  disabled: boolean;
  isSubmitDisabled: boolean;
  textColor: string;
  autoFocus: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
}

interface GlowEffectsProps {
  glowIntensity: number;
  mousePosition: Position;
  animationDuration: number;
  enabled: boolean;
}

interface RippleEffectsProps {
  ripples: RippleEffect[];
  enabled: boolean;
}

interface MenuButtonProps {
  toggleMenu: () => void;
  menuRef: React.RefObject<HTMLDivElement>;
  isMenuOpen: boolean;
  onSelectOption: (option: MenuOption) => void;
  textColor: string;
  menuOptions: MenuOption[];
}

interface SelectedOptionsProps {
  options: MenuOption[];
  onRemove: (option: MenuOption) => void;
  textColor: string;
}

interface SendButtonProps {
  isDisabled: boolean;
  textColor: string;
}

interface OptionsMenuProps {
  isOpen: boolean;
  onSelect: (option: MenuOption) => void;
  textColor: string;
  menuOptions: MenuOption[];
}

interface OptionTagProps {
  option: MenuOption;
  onRemove: (option: MenuOption) => void;
  textColor: string;
}

interface ChatInputContextProps {
  mousePosition: Position;
  ripples: RippleEffect[];
  addRipple: (x: number, y: number) => void;
  animationDuration: number;
  glowIntensity: number;
  textColor: string;
  showEffects: boolean;
}

const ChatInputContext = createContext<ChatInputContextProps | undefined>(undefined);

function useChatInputContext() {
  const context = useContext(ChatInputContext);
  if (context === undefined) {
    throw new Error("useChatInputContext must be used within a ChatInputProvider");
  }
  return context;
}

const PlusIcon = memo(function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
});

const SendButton = memo(function SendButton({ isDisabled }: SendButtonProps) {
  return (
    <button
      type="submit"
      aria-label="Send message"
      disabled={isDisabled}
      className={`ml-auto z-20 flex h-8 w-8 items-center justify-center self-center rounded-full border-0 p-0 transition-all ${
        isDisabled
          ? "cursor-not-allowed bg-gray-400 text-white/60 opacity-40"
          : "cursor-pointer bg-[#0A1217] text-white opacity-90 hover:opacity-100 hover:shadow-lg"
      }`}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`block ${isDisabled ? "opacity-50" : "opacity-100"}`}
      >
        <path
          d="M16 22L16 10M16 10L11 15M16 10L21 15"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
});

const OptionsMenu = memo(function OptionsMenu({ isOpen, onSelect, textColor, menuOptions }: OptionsMenuProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute left-0 top-full z-30 mt-1 min-w-[120px] overflow-hidden rounded-lg bg-white shadow-lg">
      <ul className="py-1">
        {menuOptions.map((option) => (
          <li
            key={option}
            className="cursor-pointer px-4 py-2 text-sm font-medium hover:bg-gray-100"
            onClick={() => onSelect(option)}
            style={{ color: textColor, fontFamily: '"Inter", sans-serif' }}
          >
            {option}
          </li>
        ))}
      </ul>
    </div>
  );
});

const OptionTag = memo(function OptionTag({ option, onRemove, textColor }: OptionTagProps) {
  return (
    <div
      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs"
      style={{
        fontFamily: '"Inter", sans-serif',
        color: textColor,
        backgroundColor: `${textColor}1A`
      }}
    >
      <span>{option}</span>
      <button
        type="button"
        onClick={() => onRemove(option)}
        className="flex h-4 w-4 items-center justify-center rounded-full"
        style={{ color: `${textColor}B3` }}
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M18 6L6 18M6 6l12 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
});

const GlowEffects = memo(function GlowEffects({
  glowIntensity,
  mousePosition,
  animationDuration,
  enabled
}: GlowEffectsProps) {
  if (!enabled) return null;

  return (
    <>
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-white/8 via-white/12 to-white/8 backdrop-blur-2xl" />

      <div
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
        style={{
          transitionDuration: `${animationDuration}ms`,
          boxShadow: `
            0 0 0 1px rgba(147, 51, 234, ${0.2 * glowIntensity}),
            0 0 8px rgba(147, 51, 234, ${0.3 * glowIntensity}),
            0 0 16px rgba(236, 72, 153, ${0.2 * glowIntensity}),
            0 0 24px rgba(59, 130, 246, ${0.15 * glowIntensity})
          `,
          filter: "blur(0.5px)"
        }}
      />

      <div
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 transition-opacity group-hover:opacity-20"
        style={{
          background: `radial-gradient(circle 120px at ${mousePosition.x}% ${mousePosition.y}%, rgba(147,51,234,0.08) 0%, rgba(236,72,153,0.05) 30%, rgba(59,130,246,0.04) 60%, transparent 100%)`
        }}
      />
    </>
  );
});

const RippleEffects = memo(function RippleEffects({ ripples, enabled }: RippleEffectsProps) {
  if (!enabled || ripples.length === 0) return null;

  return (
    <>
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="pointer-events-none absolute"
          style={{ left: ripple.x - 25, top: ripple.y - 25, width: 50, height: 50 }}
        >
          <div className="h-full w-full animate-ping rounded-full bg-gradient-to-r from-purple-400/15 via-pink-400/10 to-blue-400/15" />
        </div>
      ))}
    </>
  );
});

const InputArea = memo(function InputArea({
  value,
  setValue,
  placeholder,
  handleKeyDown,
  disabled,
  isSubmitDisabled,
  textColor,
  autoFocus,
  textareaRef
}: InputAreaProps) {
  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    const scrollHeight = textareaRef.current.scrollHeight;
    const lineHeight = 22;
    const maxHeight = lineHeight * 4 + 16;
    textareaRef.current.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
  }, [value]);

  return (
    <div className="relative flex h-full flex-1 items-center">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label="Message Input"
        rows={1}
        className="relative z-20 min-h-8 max-h-24 w-full resize-none overflow-y-auto border-0 bg-transparent px-3 py-1 pr-10 text-left text-sm font-normal outline-none placeholder:text-[#6B7280]"
        style={{
          fontFamily: '"Inter", sans-serif',
          letterSpacing: "-0.14px",
          lineHeight: "22px",
          color: textColor
        }}
        autoFocus={autoFocus}
        disabled={disabled}
      />
      <SendButton isDisabled={isSubmitDisabled} textColor={textColor} />
    </div>
  );
});

const MenuButton = memo(function MenuButton({
  toggleMenu,
  menuRef,
  isMenuOpen,
  onSelectOption,
  textColor,
  menuOptions
}: MenuButtonProps) {
  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={toggleMenu}
        aria-label="Menu options"
        className="ml-1 mr-1 flex h-8 w-8 items-center justify-center rounded-full transition-all"
        style={{ color: textColor, backgroundColor: `${textColor}1A` }}
      >
        <PlusIcon />
      </button>
      <OptionsMenu isOpen={isMenuOpen} onSelect={onSelectOption} textColor={textColor} menuOptions={menuOptions} />
    </div>
  );
});

const SelectedOptions = memo(function SelectedOptions({ options, onRemove, textColor }: SelectedOptionsProps) {
  if (options.length === 0) return null;

  return (
    <div className="relative z-20 mt-2 flex flex-wrap gap-2 pl-3 pr-3">
      {options.map((option) => (
        <OptionTag key={option} option={option} onRemove={onRemove} textColor={textColor} />
      ))}
    </div>
  );
});

export default function PromptInputDynamicGrow({
  className,
  placeholder = "Ask Qlaus",
  onSubmit = (value: string) => console.log("Submitted:", value),
  value: controlledValue,
  onValueChange,
  autoFocus = false,
  floating = true,
  disabled = false,
  glowIntensity = 0.4,
  expandOnFocus = true,
  animationDuration = 500,
  textColor = "#0A1217",
  backgroundOpacity = 0.15,
  showEffects = true,
  menuOptions = ["Auto", "Max", "Search", "Plan"] as MenuOption[]
}: ChatInputProps) {
  const [internalValue, setInternalValue] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<MenuOption[]>([]);
  const [ripples, setRipples] = useState<RippleEffect[]>([]);
  const [mousePosition, setMousePosition] = useState<Position>({ x: 50, y: 50 });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const throttleRef = useRef<number | null>(null);
  const isControlled = typeof controlledValue === "string";
  const value = isControlled ? controlledValue : internalValue;
  const setValue = (next: string) => {
    if (!isControlled) setInternalValue(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (value.trim() && !disabled) {
        onSubmit(value.trim());
        setValue("");
      }
    },
    [value, onSubmit, disabled]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as unknown as React.FormEvent);
      }
    },
    [handleSubmit]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!showEffects) return;

      if (containerRef.current && !throttleRef.current) {
        throttleRef.current = window.setTimeout(() => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (rect) {
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            setMousePosition({ x, y });
          }
          throttleRef.current = null;
        }, 50);
      }
    },
    [showEffects]
  );

  const addRipple = useCallback(
    (x: number, y: number) => {
      if (!showEffects) return;
      if (ripples.length >= 5) return;

      const newRipple: RippleEffect = { x, y, id: Date.now() };
      setRipples((prev) => [...prev, newRipple]);

      setTimeout(() => {
        setRipples((prev) => prev.filter((ripple) => ripple.id !== newRipple.id));
      }, 600);
    },
    [ripples.length, showEffects]
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      addRipple(e.clientX - rect.left, e.clientY - rect.top);
    },
    [addRipple]
  );

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const selectOption = useCallback((option: MenuOption) => {
    setSelectedOptions((prev) => (prev.includes(option) ? prev : [...prev, option]));
    setIsMenuOpen(false);
  }, []);

  const removeOption = useCallback((option: MenuOption) => {
    setSelectedOptions((prev) => prev.filter((opt) => opt !== option));
  }, []);

  const contextValue = useMemo(
    () => ({
      mousePosition,
      ripples,
      addRipple,
      animationDuration,
      glowIntensity,
      textColor,
      showEffects
    }),
    [mousePosition, ripples, addRipple, animationDuration, glowIntensity, textColor, showEffects]
  );

  const isSubmitDisabled = disabled || !value.trim();
  const hasModeSelected = selectedOptions.length > 0;
  const shouldExpandOnFocus = expandOnFocus && !hasModeSelected;
  const bgColor = `rgba(255,255,255,${Math.max(0.1, Math.min(1, backgroundOpacity))})`;

  return (
    <ChatInputContext.Provider value={contextValue}>
      <form
        onSubmit={handleSubmit}
        className={`${floating ? "sticky bottom-4 left-1/2 -translate-x-1/2" : "relative left-auto bottom-auto translate-x-0"} z-50 mx-auto min-h-12 translate-y-0 opacity-100 transition-all ease-out ${
          hasModeSelected ? "w-96" : "w-56"
        } ${shouldExpandOnFocus ? "focus-within:w-96" : ""} ${className ?? ""}`}
        style={{
          transitionProperty: "transform, opacity, left, width",
          transitionDuration: `${animationDuration}ms, 200ms, 200ms, ${animationDuration}ms`
        }}
      >
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onClick={handleClick}
          className="group relative flex min-h-full w-full flex-col overflow-visible rounded-3xl p-2 shadow-lg backdrop-blur-xl"
          style={{
            backgroundColor: bgColor,
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
            transition: `all ${animationDuration}ms ease, box-shadow ${animationDuration}ms ease`
          }}
        >
          <GlowEffects
            glowIntensity={glowIntensity}
            mousePosition={mousePosition}
            animationDuration={animationDuration}
            enabled={showEffects}
          />

          <RippleEffects ripples={ripples} enabled={showEffects} />

          <div className="relative z-20 flex items-center">
            <MenuButton
              toggleMenu={toggleMenu}
              menuRef={menuRef}
              isMenuOpen={isMenuOpen}
              onSelectOption={selectOption}
              textColor={textColor}
              menuOptions={menuOptions}
            />

            <InputArea
              value={value}
              setValue={setValue}
              placeholder={placeholder}
              handleKeyDown={handleKeyDown}
              disabled={disabled}
              isSubmitDisabled={isSubmitDisabled}
              textColor={textColor}
              autoFocus={autoFocus}
              textareaRef={textareaRef}
            />
          </div>

          <SelectedOptions options={selectedOptions} onRemove={removeOption} textColor={textColor} />
        </div>
      </form>
    </ChatInputContext.Provider>
  );
}
