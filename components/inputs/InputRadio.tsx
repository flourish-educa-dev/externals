'use client'

import { ReactNode, useEffect, useId } from 'react'
import { useFormManager } from '@/externals/utils/client';
import { typeInputProps } from './_types/input';

export default function InputRadio({
  fm,
  label,
  noLabel,
  options,
  isCleanUp,
  defaultChecked,

  className,
  onChange,
  checked,
  style,
  value,
  name,
  id,

  ...props
}: Omit<typeInputProps, 'validations' | 'placeholder'> &
  {
    options?: Array<string | number | { label: ReactNode; value: any }>;
  }) {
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
    <div className={`input-group ${className}`} style={style}>
      {!noLabel && (
        <div className='label-input-form translate-0 p-0 mx-0 mt-2 mb-1'>
          {label ?? name}
          {props.required && <span className="text-rose-600">*</span>}
        </div>
      )}
      <div className='flex items-center gap-2'>
        {options?.map((opt: any, indexOpt) => (
          <div className="input-radio" key={indexOpt}>
            <input
              {...props}
              id={`${id ?? name}-${opt?.value ?? opt}`}
              name={name}
              type="radio"
              value={opt?.value ?? opt}
              checked={checked ?? (fm.getValue(name) === (opt?.value ?? opt))}
              onChange={(e) => {
                if (onChange) onChange(e);
                fm.setValue(name, e.target.value);
              }}
              style={{ cursor: 'pointer' }}
            />
            {!noLabel && (
              <label className="cursor-pointer text-sm font-medium" htmlFor={`${id ?? name}-${opt?.value ?? opt}`}>
                {opt?.label ?? opt}
              </label>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
