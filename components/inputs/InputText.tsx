'use client'

import { HTMLInputTypeAttribute, useEffect, useId, useRef } from 'react'
import client, { useFormManager } from '@/externals/utils/client';
import { typeInputProps } from './_types/input';

export default function InputText({
  fm,
  label,
  noLabel,
  isCleanUp,
  validation,

  defaultValue,
  placeholder,
  className,
  onInput,
  value,
  name,
  id,

  ...props
}: typeInputProps & { type?: HTMLInputTypeAttribute }) {
  const refInput = useRef<HTMLInputElement>(null);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * useEffect
   */
  useEffect(() => {
    // const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    // return () => { delete fm.validations.current[prevName] }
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
    } else if (fm.invalids?.[name]) {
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
    <div className={`input-group ${className ?? ''} ${fm.invalids?.[name]?.length ? 'input-group-invalid' : ''}`}>
      {Boolean(!noLabel && props.type != 'hidden') && (
        <label onClick={() => (refInput.current?.focus())} className='label-input-form'>
          {label ?? name}
          {client.isRequired(validation) && <span className="text-rose-600">*</span>}
        </label>
      )}
      <input
        ref={refInput}
        name={name}
        id={id ?? name}
        className={`input-form`}
        value={fm.getValue(name) ?? ''}
        onInput={(e) => {
          if (onInput) onInput(e);
          fm.setValue(name, (e.target as any).value);
        }}
        placeholder={placeholder as string}
        {...props}
      />
      {Boolean(fm.invalids?.[name]?.length) && (<div className='invalid-message'>{fm.invalids?.[name]?.[0]}</div>)}
    </div>
  )
}