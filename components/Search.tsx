import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react"
import { DetailedHTMLProps, InputHTMLAttributes, MouseEvent, useEffect, useRef } from "react"
import { cn } from "../utils/fe";

export default function Search({
  onSubmit,
  className,
  placeholder,
  delay,
  defaultValue,
  value,
  autoFocus,
  ...props
}: Omit<DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>, 'onSubmit'> & {
  onSubmit?: (value: string, field?: HTMLInputElement | null) => any;
  delay?: number;
}) {
  const refSearch = useRef<HTMLInputElement>(null);
  const refBtn = useRef<HTMLDivElement>(null);
  const refClearBtn = useRef<HTMLButtonElement>(null);
  const refDelay = useRef<NodeJS.Timeout | null>(null);

  const syncValue = value !== undefined ? value : defaultValue;

  useEffect(() => {
    if (refSearch.current && syncValue !== undefined) {
      const nextStr = String(syncValue ?? '');
      if (document.activeElement !== refSearch.current && refSearch.current.value !== nextStr) {
        refSearch.current.value = nextStr;
      }
    }
  }, [syncValue]);

  useEffect(() => {
    return () => {
      if (refDelay.current) clearTimeout(refDelay.current);
    };
  }, []);

  const handleClear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (props.disabled || props.readOnly) return;
    if (refDelay.current) {
      clearTimeout(refDelay.current);
      refDelay.current = null;
    }
    if (refSearch.current) {
      refSearch.current.value = '';
      if (props.onChange) {
        props.onChange({
          target: refSearch.current,
          currentTarget: refSearch.current,
        } as any);
      }
      refSearch.current.focus();
    }
    if (onSubmit) onSubmit('', refSearch.current);
  };

  return (
    <div
      className={cn(`input-form flex items-center gap-1 max-sm:bg-gray-100/50 border-gray-200 cursor-text`, className)}
      onClick={(e) => {
        if (
          !refBtn.current?.contains?.(e.target as any) &&
          !refClearBtn.current?.contains?.(e.target as any)
        ) {
          refSearch.current?.focus();
        }
      }}
    >
      <div
        ref={refBtn}
        onClick={() => {
          if (refSearch.current == document.activeElement) {
            if (onSubmit) onSubmit(refSearch.current?.value ?? '', refSearch.current);
            if (refDelay.current) {
              clearTimeout(refDelay.current);
              refDelay.current = null;
            }
          } else refSearch.current?.focus();
        }}
        className='my-auto w-[1.5rem] shrink-0 cursor-pointer text-[1.25rem] text-gray-400'
      >
        <MagnifyingGlassIcon className="text-xl" />
      </div>
      <input
        {...props}
        autoFocus={autoFocus ?? true}
        ref={refSearch}
        className='flex-1 min-w-0'
        placeholder={placeholder ?? 'Search...'}
        defaultValue={defaultValue}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (refDelay.current) {
              clearTimeout(refDelay.current);
              refDelay.current = null;
            }
            if (onSubmit) onSubmit(refSearch.current?.value ?? '', refSearch.current);
          }
          props.onKeyDown?.(e);
        }}
        onBlur={(e) => {
          if (refDelay.current) {
            clearTimeout(refDelay.current);
            refDelay.current = null;
            if (onSubmit) onSubmit(refSearch.current?.value ?? '', refSearch.current);
          }
          props.onBlur?.(e);
        }}
        onInput={(e) => {
          const val = e.currentTarget.value;
          if (refDelay.current) clearTimeout(refDelay.current);
          refDelay.current = setTimeout(() => {
            refDelay.current = null;
            if (onSubmit) onSubmit(val, refSearch.current);
          }, delay ?? 300);
          props.onInput?.(e);
        }}
      />
      <button
        ref={refClearBtn}
        type="button"
        aria-label="Hapus kata kunci"
        title="Hapus kata kunci"
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleClear}
        className="my-auto shrink-0 p-0.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-200/70 transition-colors cursor-pointer flex items-center justify-center"
      >
        <XIcon weight="bold" className="text-sm" />
      </button>
    </div>
  )
}


