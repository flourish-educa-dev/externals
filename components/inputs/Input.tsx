'use client'

import { useId, useMemo } from 'react'
import InputText from './InputText'
import TextArea from './TextArea'
import InputCheck from './InputCheck'
import InputPassword from './InputPassword'
import InputFile from './InputFile/InputFile'
import Select, { typeSelectProps } from './Select'
import InputDate, { typeInputDateProps } from './InputDate'
import InputRadio from './InputRadio'
import { cn } from '@/externals/utils/fe'
import { TrashIcon } from '@phosphor-icons/react'
import { typeInputProps, typeInputType } from './_types/input'
import { useFormManager } from '@/externals/utils/client'
import InputFileAttachment from './InputFile/InputFileAttachment'

function renderInputByType({ exceptedOptions, ...props }: any, typeField = "text", isBulk = false): any {
  switch (typeField) {
    case 'radio': return <InputRadio {...props} />
    case 'checkbox': return <InputCheck {...props} />
    case 'textarea': return <TextArea {...props} />
    case 'file': return <InputFile {...props} />
    case 'file-attachment': return <InputFileAttachment {...props} isBulk={isBulk} />
    case 'password': return <InputPassword {...props} />
    case 'select': return <Select {...props} exceptedOptions={exceptedOptions} />
    case 'date':
    case 'datetime-local': return <InputDate {...props} />
    default: return <InputText {...props} />
  }
}

function parseKey(name: string, filterColumn?: string) {
  const m = name.match(/^(.+)\[(\d+)\]$/);
  return { col: filterColumn || (m ? m[1] : name), idx: m ? Number(m[2]) : undefined };
}

function Input({
  isBulk,
  isFilter,
  filterOperator,
  filterColumn,
  fm,
  ...props
}: typeInputProps & typeSelectProps & typeInputDateProps & {
  type?: typeInputType;
  isBulk?: boolean;
  isFilter?: boolean;
  filterOperator?: 'LIKE' | '=' | '!=' | '<' | '<=' | '>' | '>=' | 'IN' | 'NOT IN' | (string & {});
  filterColumn?: string;
}) {
  if (!fm) fm = useFormManager();
  if (!props.name) props.name = useId();
  const { name, type, label, noLabel } = props;

  const effectiveFm = useMemo(() => {
    if (!isFilter || !fm) return fm;

    const getFilterValue = (fieldName: string) => {
      const { col, idx } = parseKey(fieldName, filterColumn);
      const f = (fm.values?.filters ?? []).find((item: any) => Array.isArray(item) && item[0] === col);
      const val = f?.[2];
      return idx !== undefined ? (Array.isArray(val) ? val[idx] : (idx === 0 ? val : undefined)) : val;
    };

    const setFilterValue = (fieldName: string, val: any) => {
      const { col, idx } = parseKey(fieldName, filterColumn);
      fm.setValues((prev: any) => {
        const filters = (prev?.filters ?? []).filter((f: any) => !Array.isArray(f) || f[0] !== col);
        const existing = (prev?.filters ?? []).find((f: any) => Array.isArray(f) && f[0] === col);
        const defaultOp = filterOperator || (existing?.[1] ?? (isBulk ? 'IN' : (['text', 'textarea'].includes(type || '') ? 'LIKE' : '=')));

        if (idx !== undefined) {
          let arr = Array.isArray(existing?.[2]) ? [...existing[2]] : (existing?.[2] != null ? [existing[2]] : []);
          arr[idx] = typeof val === 'function' ? val(arr[idx]) : val;
          arr = arr.filter((v: any) => v !== '' && v !== null && v !== undefined);
          return { ...prev, filters: arr.length ? [...filters, [col, filterOperator || 'IN', arr]] : filters };
        }

        const newVal = typeof val === 'function' ? val(existing?.[2]) : val;
        const isEmpty = newVal === '' || newVal === null || newVal === undefined || (Array.isArray(newVal) && !newVal.length);
        if (!isEmpty) {
          const op = filterOperator || (Array.isArray(newVal) ? 'IN' : defaultOp);
          return { ...prev, filters: [...filters, [col, op, newVal]] };
        }
        return { ...prev, filters };
      });
    };

    const removeFilterValue = (fieldName: string) => {
      const { col, idx } = parseKey(fieldName, filterColumn);
      fm.setValues((prev: any) => {
        const filters = (prev?.filters ?? []).filter((f: any) => !Array.isArray(f) || f[0] !== col);
        if (idx !== undefined) {
          const existing = (prev?.filters ?? []).find((f: any) => Array.isArray(f) && f[0] === col);
          let arr = Array.isArray(existing?.[2]) ? [...existing[2]] : [];
          arr.splice(idx, 1);
          arr = arr.filter((v: any) => v !== '' && v !== null && v !== undefined);
          return { ...prev, filters: arr.length ? [...filters, [col, filterOperator || 'IN', arr]] : filters };
        }
        return { ...prev, filters };
      });
    };

    return { ...fm, getValue: getFilterValue, setValue: setFilterValue, removeValue: removeFilterValue };
  }, [fm, isFilter, filterOperator, filterColumn, isBulk, type]);

  if (!isBulk || type == 'file-attachment') return renderInputByType({ ...props, fm: effectiveFm }, type, isBulk);
  return (
    <>
      {!noLabel && (<div className='text-sm font-semibold capitalize mb-1 pt-3 x-label-bulk'>{label ?? name}</div>)}
      {[...(Array.isArray(effectiveFm.getValue(name)) ? effectiveFm.getValue(name) : []), null].map((_, indexVal) => {
        const notLast = (effectiveFm.getValue(name) ?? []).length != indexVal;
        return (
          <div key={indexVal} className='flex items-start pb-2 x-bulk-wrapper'>
            <div className={`grow ${notLast && '[&_.input-form]:rounded-r-none [&_.input-form]:border-r-0'}`}>
              <Input
                {...props}
                fm={effectiveFm}
                isFilter={isFilter}
                filterOperator={filterOperator}
                filterColumn={filterColumn}
                noLabel={true}
                name={`${name}[${indexVal}]`}
                type={type}
                exceptedOptions={effectiveFm.getValue(name)}
              />
            </div>
            {notLast && (
              <div
                className={cn(
                  "w-(--h) aspect-square rounded-r-md border flex cursor-pointer ",
                  "text-slate-500/90 bg-slate-500/10",
                  "hover:text-slate-500 hover:bg-slate-500/15",
                )}
                onClick={() => effectiveFm.removeValue(`${name}[${indexVal}]`)}
              >
                <TrashIcon weight='fill' className="m-auto" />
              </div>
            )}
          </div>
        );
      })}
    </>
  )
}

export default Input