'use client'

import { useFormManager } from '@/externals/utils/client';
import { cn } from '@/externals/utils/fe';
import { ChangeEventHandler, ReactNode, useEffect, useId, useRef } from 'react'

export default function ToggleSwitch({
  name,
  value,
  checked,
  onChange,
  disabled,
  className,
  noDefaultValue,
  options,
  fm,
}: {
  name?: string;
  value?: any;
  checked?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
  className?: string;
  noDefaultValue?: boolean;
  options?: Array<string | number | boolean | { label?: ReactNode; value: any }>;
  fm?: ReturnType<typeof useFormManager<any>>;
}) {
  const refCheckbox = useRef<HTMLInputElement>(null);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();

  // Active / Inactive option mapping (Default: false / true)
  const activeVal = options?.[1] !== undefined ? ((options[1] as any)?.value ?? options[1]) : true;
  const inactiveVal = options?.[0] !== undefined ? ((options[0] as any)?.value ?? options[0]) : false;

  const currentValue = fm.getValue(name) ?? value;

  const isChecked = checked ?? (
    currentValue !== undefined
      ? (currentValue === activeVal || currentValue === true || currentValue === 'on' || currentValue === 1)
      : false
  );

  useEffect(() => {
    if (value !== undefined && !noDefaultValue && fm.getValue(name) === undefined) {
      fm.setValue(name, value);
    }
  }, [value]);

  return (
    <label
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out select-none",
        isChecked ? "bg-emerald-500" : "bg-slate-300",
        { "opacity-50 cursor-not-allowed": disabled },
        className
      )}
      title={isChecked ? "Status: Aktif" : "Status: Nonaktif"}
    >
      <input
        ref={refCheckbox}
        name={name}
        type="checkbox"
        disabled={disabled}
        className="sr-only"
        checked={isChecked}
        onChange={(e) => {
          if (disabled) return;
          const nextVal = e.target.checked ? activeVal : inactiveVal;
          if (onChange) onChange(e);
          fm.setValue(name, nextVal);
        }}
      />
      <span
        className={cn(
          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
          isChecked ? "translate-x-5" : "translate-x-0"
        )}
      />
    </label>
  )
}
