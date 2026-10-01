'use client'

import { useEffect, useId } from 'react'
import { useFormManager } from '@/externals/utils/client';
import { typeInputProps } from './_types/input';

export default function InputCheck({
  fm,
  label,
  noLabel,
  isCleanUp,
  defaultChecked,

  className,
  onChange,
  checked,
  style,
  name,
  id,

  ...props
}: Omit<typeInputProps, "validations" | "placeholder">) {
  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * useEffect
   */
  useEffect(() => {
    if (defaultChecked !== undefined && fm.getValue(name) === undefined) {
      fm.setValue(name, defaultChecked ? 'on' : '');
    }
  }, [defaultChecked]);

  useEffect(() => () => {
    if (isCleanUp) fm.removeValue(name);
  }, []);



  /**
   * Render JSX
   */
  return (
    <div className={`input-checkbox ${className}`}>
      <input
        {...props}
        id={id ?? name}
        name={name}
        type="checkbox"
        checked={Boolean(checked ?? fm.getValue(name))}
        onChange={(e) => {
          if (props.readOnly || props.disabled) return e.preventDefault();
          if (onChange) onChange(e);
          fm.setValue(name, e.target.checked ? 'on' : '');
        }}
        style={{ cursor: 'pointer', ...(style ?? {}) }}
      />
      {!noLabel && (
        <label htmlFor={id ?? name}>
          {label ?? name}
        </label>
      )}
    </div>
  )
}
