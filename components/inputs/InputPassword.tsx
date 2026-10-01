'use client'

import { useEffect, useId, useRef, useState } from 'react'
import client, { useFormManager } from '@/externals/utils/client';
import { cn } from '@/externals/utils/fe';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { typeInputProps } from './_types/input';

export default function InputPassword({
  fm,
  label,
  noLabel,
  isCleanUp,
  validation,

  defaultValue,
  placeholder,
  className,
  readOnly,
  onInput,
  value,
  name,
  id,

  ...props
}: typeInputProps) {
  const refInput = useRef<HTMLInputElement>(null)
  const [isVisible, setIsVisible] = useState(false);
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
    <div className={cn(`input-group`, className, { 'input-group-invalid': fm.invalids?.[name]?.length })}>
      {(!noLabel) && (
        <label onClick={() => (refInput.current?.focus())} className={cn('label-input-form', { 'mx-2 px-1': !readOnly })}>
          {label ?? name}
          {client.isRequired(validation) && <span className="text-rose-600">*</span>}
        </label>
      )}
      <div className='flex'>
        <input
          ref={refInput}
          value={fm?.values?.[name] ?? ''}
          onInput={(e) => {
            if (onInput) onInput(e);
            fm.setValue(name, (e.target as HTMLInputElement).value);
          }}
          name={name}
          id={id ?? name}
          className={`input-form`}
          placeholder={placeholder as string}
          readOnly={readOnly}
          {...props}
          type={isVisible ? 'text' : 'password'}
        />
        <div className='flex'>
          {isVisible ? (
            <EyeSlashIcon className='my-auto ml-[-2rem] w-[1.5rem] cursor-pointer' onClick={() => setIsVisible(prev => !prev)} />
          ) : (
            <EyeIcon className='my-auto ml-[-2rem] w-[1.5rem] cursor-pointer' onClick={() => setIsVisible(prev => !prev)} />
          )}
        </div>
      </div>
      {Boolean(fm.invalids?.[name]?.length) && (<div className='invalid-message'>{fm.invalids?.[name][0]}</div>)}
    </div>
  )
}
