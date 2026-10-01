'use client'

import client, { useFormManager } from '@/externals/utils/client';
import { cn } from '@/externals/utils/fe';
import { DetailedHTMLProps, ReactNode, TextareaHTMLAttributes, useEffect, useId, useRef } from 'react'

interface typeTextAreaProps extends DetailedHTMLProps<
  TextareaHTMLAttributes<HTMLTextAreaElement>, HTMLTextAreaElement
> {
  name?: string;

  fm?: ReturnType<typeof useFormManager<any>>;
  label?: ReactNode;
  noLabel?: boolean;
  isCleanUp?: boolean;
  validation?: Record<string, any>;
}

export default function TextArea({
  fm,
  label,
  noLabel,
  isCleanUp,
  validation,

  defaultValue,
  className,
  onInput,
  value,
  name,
  id,

  ...props
}: typeTextAreaProps) {
  const refInput = useRef<HTMLTextAreaElement>(null);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * useEffect
   */
  useEffect(() => {
    const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    return () => { delete fm.validations.current[prevName] }
  }, [validation, name]);

  useEffect(() => {
    if (![undefined, fm.getValue(name)].includes(value)) {
      fm.setValue(name, value);
    } else if (defaultValue !== undefined && fm.getValue(name) === undefined) {
      fm.setValue(name, defaultValue);
    }
  }, [value, defaultValue]);

  useEffect(() => {
    if (fm.validations.current[name]) {
      client.validateInput(fm, name)
    } else if (fm.invalids[name]) {
      fm.setInvalids(({ ...prev }) => { delete prev?.[name]; return prev; });
    }
  }, [fm.getValue(name)]);

  useEffect(() => () => {
    if (isCleanUp) {
      fm.removeValue(name);
      delete fm.validations.current[name];
    }
  }, []);



  /**
   * Render JSX
   */
  return (
    <div className={cn("input-group", className, { 'input-group-invalid': fm.invalids?.[name]?.length })}>
      {(!noLabel) && (
        <label onClick={() => (refInput.current?.focus())} className='label-input-form'>
          {label ?? name}
          {client.isRequired(validation) && <span className="text-rose-600">*</span>}
        </label>
      )}
      <textarea
        ref={refInput}
        value={fm.getValue(name) ?? ''}
        onInput={(e) => {
          if (onInput) onInput(e);
          fm.setValue(name, (e.target as HTMLInputElement).value);
        }}
        name={name}
        id={id ?? name}
        className={`input-form`}
        {...props}
      ></textarea>
      {Boolean(fm.invalids?.[name]?.length) && (
        <div className='invalid-message'>{fm.invalids?.[name]?.[0]}</div>
      )}
    </div>
  )
}
