'use client'

import { useEffect, useId, useRef, useState } from 'react'
import client, { useFormManager } from '@/externals/utils/client';
import fe, { cn } from '@/externals/utils/fe';
import { DayPicker } from 'react-day-picker';
import { id as localeID } from "react-day-picker/locale";
import DateField from './_partials/DateField';
import { CalendarBlankIcon, XIcon } from '@phosphor-icons/react';
import Dropdown from '../popups/Dropdown';
import { typeInputProps } from './_types/input';



export interface typeInputDateProps {
  mode?: "single" | "multiple" | "range";
}

export default function InputDate({
  mode = "single",

  fm,
  label,
  noLabel,
  isCleanUp,
  validation,

  defaultValue,
  className,
  readOnly,
  onChange,
  value,
  name,
  type,
  id,

  ...props
}:
  Omit<typeInputProps, "placeholder"> &
  { type?: "date" | "datetime-local"; } &
  typeInputDateProps
) {
  const dropdownHeight = 150;
  const refWrapper = useRef<HTMLDivElement>(null);
  const refDateStart = useRef<HTMLInputElement>(null);
  const refTimeStart = useRef<HTMLInputElement>(null);
  const refDateEnd = useRef<HTMLInputElement>(null);
  const refTimeEnd = useRef<HTMLInputElement>(null);
  const refDateMultiples = useRef<(HTMLInputElement | null)[]>([]);
  const refDateSingle = useRef<HTMLInputElement>(null);
  const refTimeSingle = useRef<HTMLInputElement>(null);
  const refMode = useRef('');
  const [Month, setMonth] = useState<Date>(new Date());
  const [IsFocus, setIsFocus] = useState(false);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * Function handler
   */
  function toFormatInput(date: any, withTime?: boolean) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(Number(d))) return '';
    let result = String(d.getFullYear());
    result += '-' + String(d.getMonth() + 1).padStart(2, '0');
    result += '-' + String(d.getDate()).padStart(2, '0');
    if (withTime ?? (type == "datetime-local")) {
      result += "T" + String(d.getHours()).padStart(2, '0') + ":" + String(d.getMinutes()).padStart(2, '0');
    }
    return result;
  }



  /**
   * useEffect
   */
  useEffect(() => {
    const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    return () => { delete fm.validations.current[prevName] }
  }, [validation, name]);

  useEffect(() => {
    if (fm.validations.current[name]) {
      client.validateInput(fm, name)
    } else if (fm.invalids[name]) {
      fm.setInvalids(({ ...prev }) => { delete prev?.[name]; return prev; });
    }
  }, [fm.getValue(name)]);

  useEffect(() => {
    if (refMode.current != mode) refMode.current = mode;
    let newValue = value;
    if (!newValue && defaultValue) newValue = defaultValue;
    if (newValue === undefined) newValue = fm.getValue(name);
    const shortHandNewValue = newValue?.start_at ?? (Array.isArray(newValue) ? newValue?.[0] : newValue);
    if (mode == "multiple") {
      const newSelecteds: any[] = (Array.isArray(newValue) ? newValue : [newValue?.start_at ?? newValue, newValue?.end_at])
        .filter((ns) => ns).map((ns) => toFormatInput(ns));
      if (JSON.stringify(newSelecteds) != JSON.stringify(newValue)) {
        fm.setValue(name, newSelecteds);
        setTimeout(() => {
          (newSelecteds as any[]).forEach((val, index) => fe.changeAttr(refDateMultiples.current[index], 'value', val));
        }, 100);
      }
    } else if (mode == "range") {
      if (
        !["start_at", "end_at"].find((k) => Object.keys(newValue ?? {}).includes(k)) ||
        JSON.stringify(fm.getValue(name)) != JSON.stringify(newValue)
      ) {
        const newStartAt = toFormatInput(shortHandNewValue);
        const newEndAt = toFormatInput(newValue?.end_at ?? (Array.isArray(newValue) ? newValue?.[1] : newValue));
        fe.changeAttr(refDateStart.current, 'value', newStartAt);
        fe.changeAttr(refDateEnd.current, 'value', newEndAt);
      }
    } else {
      if (fm.getValue(name) != newValue) {
        const newSelected = toFormatInput(shortHandNewValue);
        fe.changeAttr(refDateSingle.current, 'value', newSelected);
      }
    }
    if (shortHandNewValue) {
      const monthNew = new Date(shortHandNewValue);
      if (
        !isNaN(monthNew.getTime()) &&
        (monthNew.getFullYear() != Month.getFullYear() ||
          monthNew.getMonth() != Month.getMonth())
      ) setMonth(monthNew);
    }
  }, [fm.getValue(name), value, defaultValue, mode]);

  useEffect(() => () => {
    if (isCleanUp) {
      fm.removeValue(name);
      delete fm.validations.current[name];
    }
  }, []);



  /**
   * Render JSX
   */
  const inputRect = refWrapper.current?.parentElement?.getBoundingClientRect() ?? {} as DOMRect;
  const showAbove = (typeof window == 'undefined' ? 0 : window.innerHeight) - inputRect.bottom < dropdownHeight && inputRect.top > dropdownHeight;
  return (
    <div className={cn("input-group relative", className, { "input-group-invalid": fm.invalids?.[name]?.length })}>
      {!noLabel && (
        <label htmlFor={id ?? name} onClick={() => setIsFocus(true)} className={cn('label-input-form', { 'mx-2 px-1': !readOnly })}>
          {label ?? name}{client.isRequired(validation) && <span className="text-rose-600">*</span>}
        </label>
      )}
      <div ref={refWrapper} className={cn('input-form flex items-center gap-1', { 'border px-3': !readOnly })}>
        {(() => {
          if (mode == "multiple") {
            return ((Array.isArray(fm.getValue(name)) ? fm.getValue(name) : []).map((s: any, indexS: any) => (
              <div key={indexS} className='flex items-center gap-1.5 border border-gray-300 text-[13px] font-medium py-[2px] rounded-full px-2'>
                <input
                  ref={(el) => { refDateMultiples.current[indexS] = el }}
                  {...props} readOnly={readOnly} name={name} id={id ?? name} className='hidden'
                  value={toFormatInput(s)} onChange={(e) => onChange?.(e, indexS)}
                />
                <span className='ml-1'>{toFormatInput(s, false).split('-').reverse().join('/')}</span>
                <span
                  className='cursor-pointer hover:text-red-500'
                  onClick={() => { fm.setValue(name, (prev: any[]) => prev.filter((_, rmId) => indexS != rmId)) }}
                >
                  <XIcon weight='bold' className='text-2xs' />
                </span>
              </div>
            )));
          } else if (mode == "range") {
            return (<>
              <input
                {...props} readOnly={readOnly} ref={refDateStart} name={name} id={id ?? name} className='hidden'
                value={fm.getValue(name)?.start_at ?? ""} onChange={(e) => {
                  const newValue = e.target.value;
                  onChange?.(e, "start");
                  fm.setValue(name, (prev: any) => ({ start_at: newValue, end_at: prev?.end_at ?? "" }));
                }}
              />
              <DateField
                type={type} value={fm.getValue(name)?.start_at}
                onChange={(newVal) => { fe.changeAttr(refDateStart.current, 'value', newVal) }}
              />
              <span className='pl-2 pr-3'>s/d</span>
              <input
                {...props} readOnly={readOnly} ref={refDateEnd} name={name} id={id ?? name} className='hidden'
                value={fm.getValue(name)?.end_at ?? ""} onChange={(e) => {
                  const newValue = e.target.value;
                  onChange?.(e, "end");
                  fm.setValue(name, (prev: any) => ({ start_at: prev?.start_at ?? "", end_at: newValue }));
                }}
              />
              <DateField
                type={type} value={fm.getValue(name)?.end_at}
                onChange={(newVal) => { fe.changeAttr(refDateEnd.current, 'value', newVal) }}
              />
            </>);
          } else {
            return (<>
              <input
                {...props} readOnly={readOnly} ref={refDateSingle} name={name} id={id ?? name} className='hidden'
                value={fm.getValue(name) ?? ""} onChange={(e) => {
                  onChange?.(e);
                  fm.setValue(name, e.target.value);
                }}
              />
              <DateField
                type={type} value={fm.getValue(name)}
                onChange={(newVal) => { fe.changeAttr(refDateSingle.current, 'value', newVal) }}
              />
            </>);
          }
        })()}
        {!readOnly && (
          <div className='grow h-full flex items-center justify-end cursor-pointer' onClick={() => setIsFocus(true)}>
            <CalendarBlankIcon weight='duotone' style={{ fontSize: "18px" }} />
          </div>
        )}
      </div>

      <Dropdown show={IsFocus} toHide={setIsFocus} className={`w-min shadow-none my-2 ${showAbove ? "bottom-full" : "top-full"}`}>
        <div className='[&_.rdp-dropdowns]:ml-2 py-1 px-2'>
          {(type == "datetime-local" && mode != "multiple") && (<>
            {mode == "range" ? (
              <div className='mt-3'>
                <div className='absolute right-3 top-4 z-1'>
                  <input
                    ref={refTimeStart} type="time" className=''
                    defaultValue={String(fm.getValue(name)?.start_at ?? '').split("T")[1] ?? "00:00"}
                    onChange={(e) => {
                      fe.changeAttr(refDateStart.current, 'value', `${String(fm.getValue(name)?.start_at ?? '').split("T")[0]}T${e.target.value}`)
                    }}
                  />
                  <input
                    ref={refTimeEnd} type="time" className=''
                    defaultValue={String(fm.getValue(name)?.end_at ?? '').split("T")[1] ?? "00:00"}
                    onChange={(e) => {
                      fe.changeAttr(refDateEnd.current, 'value', `${String(fm.getValue(name)?.end_at ?? '').split("T")[0]}T${e.target.value}`)
                    }}
                  />
                </div>
              </div>
            ) : (
              <input
                ref={refTimeSingle} type="time" className='absolute right-3 top-4 z-1'
                defaultValue={String(fm.getValue(name) ?? '').split("T")[1] ?? "00:00"}
                onChange={(e) => {
                  fe.changeAttr(refDateSingle.current, 'value', `${String(fm.getValue(name)).split("T")[0]}T${e.target.value}`)
                }}
              />
            )}
          </>)}
          <DayPicker
            animate hideNavigation captionLayout="dropdown" locale={localeID} mode={(mode ?? "single") as any}
            month={Month}
            onMonthChange={setMonth}
            selected={(() => {
              if (mode == "multiple") return (Array.isArray(fm.getValue(name)) ? fm.getValue(name) : [])?.map((s: any) => new Date(s));
              if (mode == "range") {
                const displayed: any = {};
                if (fm.getValue(name)?.start_at) displayed.from = new Date(fm.getValue(name)?.start_at);
                if (fm.getValue(name)?.end_at) displayed.to = new Date(fm.getValue(name)?.end_at);
                return displayed;
              }
              return new Date(fm.getValue(name));
            })()}
            onSelect={(newDate: any) => {
              if (mode == "multiple") {
                fm.setValue(name, (newDate as any[])?.map((s) => toFormatInput(s)));
              } else if (mode == "range") {
                if (newDate?.from) newDate.from.setHours?.(...(String(refTimeStart.current?.value ?? "").split(":")));
                if (newDate?.to) newDate.to.setHours?.(...(String(refTimeEnd.current?.value ?? "").split(":")));
                fe.changeAttr(refDateStart.current, 'value', toFormatInput(newDate?.from));
                fe.changeAttr(refDateEnd.current, 'value', toFormatInput(newDate?.to));
              } else {
                if (newDate) newDate.setHours?.(...(String(refTimeSingle.current?.value ?? "").split(":")));
                fe.changeAttr(refDateSingle.current, 'value', toFormatInput(newDate));
                setIsFocus(false);
              }
            }}
          />
        </div>
      </Dropdown>
      {fm.invalids?.[name]?.length && (<div className="invalid-message">{fm.invalids?.[name]?.[0]}</div>)}
    </div>
  );
}