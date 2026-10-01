import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { DetailedHTMLProps, InputHTMLAttributes, useEffect, useRef } from "react"
import { cn } from "../utils/fe";

export default function Search({
  onSubmit,
  className,
  placeholder,
  delay,
  defaultValue,
  value,
  ...props
}: Omit<DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>, 'onSubmit'> & {
  onSubmit?: (value: string, field?: HTMLInputElement | null) => any;
  delay?: number;
}) {
  const refSearch = useRef<HTMLInputElement>(null);
  const refBtn = useRef<HTMLDivElement>(null);
  const refDelay = useRef<NodeJS.Timeout | null>(null);

  const syncValue = value !== undefined ? value : defaultValue;

  useEffect(() => {
    if (refSearch.current && syncValue !== undefined) {
      if (document.activeElement !== refSearch.current && refSearch.current.value !== String(syncValue ?? '')) {
        refSearch.current.value = String(syncValue ?? '');
      }
    }
  }, [syncValue]);

  return (
    <div
      className={cn(`input-form flex items-center gap-1 max-sm:bg-gray-100/50 border-gray-200 cursor-text`, className)}
      onClick={(e) => {
        if (!refBtn.current?.contains?.(e.target as any)) refSearch.current?.focus()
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
        className='my-auto w-[1.5rem] cursor-pointer text-[1.25rem] text-gray-400'
      >
        <MagnifyingGlassIcon className="text-xl" />
      </div>
      <input
        ref={refSearch}
        className='flex-1'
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
          }, delay ?? 1000);
          props.onInput?.(e);
        }}
        {...props}
      />
    </div>
  )
}


