'use client'
import { ReactNode, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom';
import client, { useFormManager } from '@/externals/utils/client';
import fe, { api, cn } from '@/externals/utils/fe';
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { typeInputProps } from './_types/input';

export interface typeSelectProps {
  exceptedOptions?: any[];
  options?: Array<string | number | { label: ReactNode; value: any }>;
  optionFromApi?: {
    primaryKey?: string;
    url: string;
    objParams?: Record<string, any>;
    render: (data: Record<string, any>[]) => ({ label: ReactNode; value: string | number }[]);
    /**
     * Seconds as param when cache need to refresh.
     * @unit seconds
     */
    staleTime?: number;
  };
  onSearch?: (value: string) => any;
  noSearch?: boolean;
  noUnset?: boolean;
  noIcon?: boolean;
}

export default function Select({
  noIcon,
  noLabel,
  noUnset,
  noSearch,
  onSearch,
  isCleanUp,
  validation,
  exceptedOptions,
  optionFromApi,
  options,

  fm,
  label,
  disabled,
  readOnly,
  defaultValue,
  placeholder,
  className,
  value,
  name,
  id,

  ...props
}: typeInputProps & typeSelectProps) {
  if (!fm) fm = useFormManager();
  if (!name) name = useId();
  const refMobileStage1 = useRef<HTMLDivElement>(null);
  const refMobileStage2 = useRef<HTMLDivElement>(null);
  const refInput = useRef<HTMLInputElement>(null);
  const refDropDown = useRef<HTMLDivElement>(null);
  const [IsFocus, setIsFocus] = useState(false);
  const [SelectedOption, setSelectedOption] = useState<{ value?: any; label?: any } | undefined>();

  const dropdownHeight = 150;
  const screenWidth = client.getScreenWidth();
  const isMobile = screenWidth > 0 && screenWidth < 640;



  /**
   * Function Handler
   */
  function onHideMobile() {
    refMobileStage1.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => setIsFocus(false), 100);
  }



  /**
   * Use Effect
   */
  useEffect(() => {
    const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    return () => { delete fm.validations.current[prevName] }
  }, [validation, name]);

  useEffect(() => {
    // Get new value
    const fmValue = fm?.getValue(name);
    let newValue = fmValue;
    if (![undefined, newValue].includes(value)) newValue = value;
    else if (defaultValue !== undefined && newValue === undefined) newValue = defaultValue;

    // Load selected option
    if ((SelectedOption?.value != newValue) || (noUnset && !newValue)) {
      const selectedOption: any = options?.find((opt: any) => (opt?.value || opt) == newValue) ?? (noUnset ? options?.[0] : undefined);
      if (selectedOption) {
        setSelectedOption({ label: selectedOption?.label ?? selectedOption, value: selectedOption?.value ?? selectedOption });
        if ((selectedOption?.value ?? selectedOption) != fmValue) fm.setValue(name, selectedOption?.value ?? selectedOption);
      } else if (optionFromApi && newValue) {
        let { render, primaryKey, url, ...propsApi } = optionFromApi;
        const now = Date.now();
        type typeCache = { exec_at: number; fetch?: Promise<Response>; ids: any[]; }
        if (!window.__selectedOptions) window.__selectedOptions = {};
        let cache: typeCache | undefined = window.__selectedOptions[url]?.find((x: any) => (x.exec_at > now));

        if (!cache) {
          cache = { exec_at: now + 50, ids: [newValue] };
          window.__selectedOptions[url] = [...(window.__selectedOptions[url] ?? []), cache];
        } else cache.ids = [...(cache.ids ?? []), newValue];

        setTimeout(() => {
          const finalUrl = url + (url.includes('?') ? '&' : '?') + `filters=${JSON.stringify([primaryKey ?? 'id', 'in', cache.ids])}`;
          if (!cache?.fetch) cache.fetch = api({ url: finalUrl, ...propsApi });
          cache.fetch.then(async (res) => {
            if (res.status == 200) {
              const dataResponses = ((await (res.clone()).json())?.data || [])?.filter((data: any) => data?.[primaryKey?.split('.')?.pop() ?? 'id'] == newValue) ?? [];
              const newSelectedOption = optionFromApi.render(dataResponses)?.[0]
              setSelectedOption(newSelectedOption);
              if ((newSelectedOption?.value ?? newSelectedOption) != newValue) fm.setValue(name, newSelectedOption?.value ?? newSelectedOption);
            }
          });
        }, 50);
      } else setSelectedOption(undefined);
    }
  }, [fm?.getValue(name), value, defaultValue, optionFromApi?.objParams, options]);


  useEffect(() => () => {
    if (isCleanUp) {
      fm.removeValue(name);
      delete fm.validations.current[name];
    }
  }, []);

  useEffect(() => {
    if (IsFocus && isMobile) {
      document.body.style.overflow = 'hidden';
      if (refMobileStage2.current) {
        refMobileStage2.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        refMobileStage2.current.onclick = onHideMobile;
        if (refMobileStage1.current) refMobileStage1.current.onclick = onHideMobile;
      }
    } else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [IsFocus, isMobile]);



  /**
   * Rendered JSX
   */
  const inputRect = refInput.current?.parentElement?.getBoundingClientRect() ?? {} as DOMRect;
  const showAbove = (typeof window == 'undefined' ? 0 : window.innerHeight) - inputRect.bottom < dropdownHeight && inputRect.top > dropdownHeight;
  return (
    <div className={`relative ${fm.invalids?.[name]?.length ? 'input-group-invalid' : "input-group"}`}>
      {(!noLabel) && (
        <label
          onClick={() => { if (!(disabled || readOnly)) setIsFocus(true) }}
          className={cn('label-input-form', { 'mx-2 px-1': !readOnly })}
        >
          {label ?? name}
          {client.isRequired(validation) && <span className="text-rose-600">*</span>}
        </label>
      )}
      <input
        {...props}
        ref={refInput} id={id ?? name} name={name} value={fm?.getValue(name) ?? ''}
        disabled={disabled} readOnly={true} type='text'
        style={{ display: 'none', ...(props?.style ?? {}) }}
      />
      <div
        className={cn(`input-form cursor-pointer`, {
          'cursor-default': disabled || readOnly,
          'input-form-disabled': disabled,
          'input-form-focus': IsFocus,
          'border px-3': !readOnly
        }, className)}
        onClick={() => { if (!(disabled || readOnly) && !IsFocus) setIsFocus(true) }}
      >
        <div className={`h-full w-full flex items-center relative ${!(noIcon || disabled || readOnly) && 'pr-6'}`}>
          {SelectedOption?.label ?? (<span className='text-gray-400'>{placeholder}</span>)}
          {!(noIcon || disabled || readOnly) && (<CaretDownIcon className='absolute right-0' />)}
        </div>
      </div>
      {Boolean(fm?.invalids?.[name]?.length) && (<div className='invalid-message'>{fm?.invalids?.[name][0]}</div>)}
      {IsFocus && (
        !isMobile ? (
          <div ref={refDropDown} className={`x-option absolute inset-x-0 z-10 py-0.5 text-sm ${showAbove ? "bottom-full" : "top-full"}`}>
            <div className={`card overflow-hidden bg-white shadow-xl rounded-lg border min-w-min ${Boolean(showAbove) && ('flex flex-col-reverse')}`}>
              <RenderOptionSelect
                optionFromApi={optionFromApi}
                options={options}
                isMobile={isMobile}
                refDropDown={refDropDown}
                dropdownHeight={dropdownHeight}
                noSearch={noSearch}
                onSearch={onSearch}
                noUnset={noUnset}
                validation={validation}
                fm={fm}
                name={name}
                refInput={refInput}
                setSelectedOption={setSelectedOption}
                onHideMobile={onHideMobile}
                setIsFocus={setIsFocus}
                exceptedOptions={exceptedOptions}
              />
            </div>
          </div>
        ) : (
          typeof window !== 'undefined' && createPortal(
            <div
              className="fixed inset-0 z-20 overflow-auto bg-black/50"
              style={{ scrollbarWidth: "none", scrollSnapType: "both mandatory" }}
              onClick={(e) => { if (e.target == e.currentTarget) onHideMobile(); }}
              onScroll={(event) => { if ((event.target as HTMLDivElement).scrollTop == 0) onHideMobile(); }}
            >
              <div ref={refMobileStage1} className="h-[50vh] snap-start" />
              <div ref={refMobileStage2} className="h-[calc(50vh-4rem)] snap-start" />
              <div className="bg-white rounded-t-2xl max-w-2xl w-full mx-auto py-1.5 transition-transform duration-200 ease-out h-max scroll-mt-[2rem] snap-start">
                <div className="w-[3rem] h-1 mx-auto bg-gray-400 rounded-full mb-1" />
                {!noLabel && (<div className="flex items-center px-4 pb-2 font-bold text-lg capitalize">
                  {label ?? name}
                </div>
                )}
                <div className='min-h-[50vh]'>
                  <RenderOptionSelect
                    optionFromApi={optionFromApi}
                    options={options}
                    isMobile={isMobile}
                    refDropDown={refDropDown}
                    dropdownHeight={dropdownHeight}
                    noSearch={noSearch}
                    onSearch={onSearch}
                    noUnset={noUnset}
                    validation={validation}
                    fm={fm}
                    name={name}
                    refInput={refInput}
                    setSelectedOption={setSelectedOption}
                    onHideMobile={onHideMobile}
                    setIsFocus={setIsFocus}
                    exceptedOptions={exceptedOptions}
                  />
                </div>
              </div>
            </div>,
            document.body
          )
        )
      )}
    </div>
  )
}


function RenderOptionSelect({
  optionFromApi,
  options,
  isMobile,
  refDropDown,
  dropdownHeight,
  noSearch,
  onSearch,
  noUnset,
  validation,
  fm,
  name,
  refInput,
  setSelectedOption,
  onHideMobile,
  setIsFocus,
  exceptedOptions
}: {
  optionFromApi?: typeSelectProps['optionFromApi'];
  options?: typeSelectProps['options'];
  isMobile: boolean;
  refDropDown: React.RefObject<HTMLDivElement | null>;
  dropdownHeight: number;
  noSearch?: boolean;
  onSearch?: typeSelectProps['onSearch'];
  noUnset?: boolean;
  validation?: any;
  fm: any;
  name: string;
  refInput: React.RefObject<HTMLInputElement | null>;
  setSelectedOption: React.Dispatch<React.SetStateAction<undefined | { value?: any; label?: any }>>;
  onHideMobile: () => void;
  setIsFocus: React.Dispatch<React.SetStateAction<boolean>>;
  exceptedOptions?: any[];
}) {
  const refTimeoutSearch = useRef<NodeJS.Timeout>(null);
  const refLoading = useRef<HTMLDivElement>(null);
  const refLoadOption = useRef({ is_loading: false, page: 0, last_page: 1, requestId: {} as Record<string, any> });
  const [Search, setSearch] = useState('');
  const [CurrentOptions, setCurrentOptions] = useState<any[]>([]);

  async function loadOptions() {
    if (!optionFromApi || options) return;
    refLoadOption.current.is_loading = true;
    const currentPage = refLoadOption.current.page;
    const objParams = { search: Search, page: currentPage + 1 };
    if (objParams.page > refLoadOption.current.last_page) return;

    // Handle overlap on fetching data
    const now = Date.now();
    const requestKey = JSON.stringify(objParams);
    refLoadOption.current.requestId[requestKey] = now;

    // Fetching new options
    const resOptions = await api({
      url: optionFromApi.url,
      objParams: { ...objParams, ...(optionFromApi.objParams ?? {}) },
      staleTime: optionFromApi.staleTime
    });
    if ((resOptions.status == 200) && (now >= refLoadOption.current.requestId[requestKey])) {
      const { data, paginate } = await resOptions.json();
      refLoadOption.current = { ...refLoadOption.current, ...(paginate || {}), is_loading: false };
      setCurrentOptions((prev) => ([...((currentPage != 0) ? prev : []), ...(optionFromApi.render(data || []))]));
    }
  }

  useEffect(() => {
    if (options != undefined) setCurrentOptions(options);
    else if (optionFromApi) {
      loadOptions();

      const observer = new IntersectionObserver((entries) => {
        if (optionFromApi && entries[0].isIntersecting) {
          const { is_loading, page, last_page } = refLoadOption.current;
          if (!is_loading && page < last_page) loadOptions();
        }
      }, { root: refDropDown.current, rootMargin: "0px", threshold: 0.1, });
      if (refLoading.current) observer.observe(refLoading.current);

      return () => {
        if (observer instanceof IntersectionObserver) observer.disconnect();
      }
    }
  }, []);

  useEffect(() => {
    function onClickOutSide(event: MouseEvent) {
      if (!isMobile && !refDropDown.current?.contains(event.target as Node)) setIsFocus(false);
    }
    if (!isMobile) setTimeout(() => document.addEventListener("click", onClickOutSide), 300);
    return () => document.removeEventListener("click", onClickOutSide);
  }, [])




  return (
    <>
      {!noSearch && (
        <div className={`border-b bg-gray-200 ${isMobile ? 'px-4 py-2' : 'px-2 py-1'}`}>
          <input
            autoFocus={!isMobile}
            placeholder='Search...'
            className='input-form rounded-md focus:border-slate-200 sm:h-[2.25rem] h-[2.5rem]'
            onChange={(e) => {
              if (refTimeoutSearch.current) clearTimeout(refTimeoutSearch.current);
              setSearch(e.target.value ?? '');
              onSearch?.(e.target.value ?? '');
              refTimeoutSearch.current = setTimeout(() => {
                refLoadOption.current.page = 0;
                loadOptions();
              }, 1000);
            }}
            value={Search ?? ''}
          />
        </div>
      )}
      <div
        ref={refDropDown}
        className="relative overflow-auto"
        style={{ maxHeight: isMobile ? '90vh' : `${dropdownHeight}px` }}
      >
        <div className='divide-y divide-slate-200'>
          {[
            ...((noUnset || client.isRequired(validation)) ? [] : [{ value: '', label: "-- Pilih --" }]),
            ...(CurrentOptions ?? []).filter((opt) => String(opt?.label ?? opt).toLowerCase().includes(Search?.toLowerCase()))
          ].map((option, indexOption) => {
            const newValue = option?.value ?? option;
            if (exceptedOptions?.includes(newValue)) return;
            const isSelected = newValue == fm?.getValue(name);
            return (
              <div
                key={indexOption}
                className={cn(
                  isSelected ? 'bg-slate-100' : 'hover:bg-slate-50',
                  isMobile ? 'px-6' : 'px-3',
                  `truncate min-h-[3rem] sm:min-h-[2.25rem] flex items-center gap-2 cursor-pointer text-gray-700`,
                )}
                onClick={() => {
                  if (fm?.getValue(name) != newValue) {
                    fm.setValue(name, newValue);
                    setSelectedOption({ label: option?.label ?? option, value: option?.value ?? option });
                    if (refInput.current) refInput.current.dataset.label = option?.label ?? option;
                    fe.changeAttr(refInput.current, 'value', newValue);
                  }
                  if (isMobile) setTimeout(onHideMobile, 200);
                  else setIsFocus(false);
                }}
              >{option?.label ?? option} {isSelected && <CheckIcon weight='bold' className='text-green-500' />}</div>
            )
          })}
          {optionFromApi && (
            <div ref={refLoading} className="py-2">
              {(refLoadOption.current.page < refLoadOption.current.last_page) && (
                <div className="text-center text-gray-500">Loading...</div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
};