
import { useFormManager } from '@/externals/utils/client';
import { cn } from '@/externals/utils/fe';
import { ChangeEventHandler, ReactNode, useEffect, useId, useRef } from 'react'

export default function RadioSwitch({
  name,
  value,
  onChange,
  disabled,
  className,

  noDefaultValue,
  isSmall,
  options,
  fm,
}: {
  name?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
  className?: string;
  noDefaultValue?: boolean;

  isSmall?: boolean;
  options?: Array<string | number | { label: ReactNode; value: any }>;
  fm?: ReturnType<typeof useFormManager<any>>;
}) {
  const refRadioInput = useRef<(HTMLInputElement)[]>([]);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * Use effect
   */
  useEffect(() => {
    if (options?.length && !noDefaultValue) {
      if (options.find((opt: any) => (opt?.value ?? opt) == value)) {
        fm.setValue(name, value);
      } else if (!fm?.values?.[name]) {
        setTimeout(() => {
          if (refRadioInput.current.length && !fm?.values?.[name]) refRadioInput.current[0]?.click();
        }, 300); // Avoiding race condition with initial state
      }
    }
  }, [refRadioInput.current, fm?.values?.[name], options, value]);



  /**
   * Render JSX
   */
  return (
    <div className={cn(`h-(--h) text-sm p-[.2rem] flex items-center bg-gray-200 rounded-md text-black/80`, className)}>
      {options?.map((option: any, indexOption) => {
        const label = option.label ?? option;
        return (
          <label
            key={indexOption}
            className={cn(
              'w-full h-full px-4 truncate flex justify-center items-center cursor-pointer rounded',
              '[&:has(input:checked)]:bg-white [&:has(input:checked)]:text-black',
              { 'hidden': isSmall && (option?.value ?? option) != fm.getValue(name) }
            )}
          >
            <input
              name={name}
              disabled={disabled}
              type="radio"
              className='hidden'
              value={option?.value ?? option}
              ref={(element) => { if (element) refRadioInput.current[indexOption] = element }}
              checked={fm.getValue(name) == (option?.value ?? option)}
              onClick={(event) => {
                if (isSmall) {
                  event.preventDefault();
                  refRadioInput.current[(indexOption + 1) % options.length]?.click();
                }
              }}
              onChange={(e) => {
                if (!disabled) {
                  if (onChange) onChange(e);
                  fm.setValue(name, option?.value ?? option);
                }
              }}
            />
            {isSmall ? String(label)?.[0] : label}
          </label>
        )
      })}
    </div>
  )
}
