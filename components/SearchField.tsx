'use client'

import { BookmarkSimpleIcon, DotsThreeOutlineIcon, FadersIcon, FunnelIcon, FunnelSimpleIcon, GearFineIcon, MagnifyingGlassIcon, PlusIcon, TextAaIcon, TrashIcon, TrashSimpleIcon, XIcon } from "@phosphor-icons/react";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";
import Modal from "./popups/Modal";
import { typeDataTable, typeUtilityTable } from "./tables/Table";
import Input from "./inputs/Input";
import Confirm from "./popups/Confirm";
import { useFormManager } from '../utils/client';
import { cn } from '../utils/fe';

const masterOperators: Record<string, string> = { 'LIKE': '≅', '=': '=', '!=': '≠', '<': '<', '<=': '≤', '>': '>', '>=': '≥' };

export default function SearchField({ stateDataTable, fmParams, className, noSearch, noFilter }: {
  stateDataTable?: [typeDataTable, Dispatch<SetStateAction<typeDataTable>>];
  fmParams?: ReturnType<typeof useFormManager<any>>;
  className?: string;
  noSearch?: boolean;
  noFilter?: boolean;
}) {
  const [DataTable, setDataTable] = stateDataTable ?? useState<typeDataTable>({});
  if (!fmParams) fmParams = useFormManager();

  const refSearchField = useRef<HTMLInputElement>(null);
  const fmTmpParams = useFormManager();
  const [ShortFilter, setShortFilter] = useState<string | null>(null);
  const [VisibilityColumns, setVisibilityColumns] = useState<Record<string, boolean>>({});
  const [FavFilters, setFavFilters] = useState<Array<{
    label?: string; filter?: any; visibility?: any; sorting?: any; action?: 'rename' | 'delete' | 'sync'; showAction?: boolean;
    // isRenaming?: boolean;
    // confirmDelete?: boolean;
    // confirmSync?: boolean;
  }>>([]);



  /**
   * Use effect
   */
  useEffect(() => {
    if (DataTable.id) {
      const newFavFilters = localStorage.getItem(DataTable.id);
      try { setFavFilters(JSON.parse(newFavFilters ?? '')); } catch (error) { }
    }
  }, [DataTable.id]);



  /**
   * Render JSX
   */
  return (
    <div className={cn(
      'xl:relative flex items-center gap-1 h-(--h) max-w-5xl',
      noSearch ? '' : 'border rounded-lg lg:min-w-md',
      className
    )}>
      {!noSearch && (
        <div className="pl-2.5 pr-1 mt-px flex cursor-default">
          <MagnifyingGlassIcon weight="bold" className="m-auto" />
        </div>
      )}
      <div className="flex items-center gap-1 overflow-auto [&::-webkit-scrollbar]:hidden">
        {fmParams.getValue('filters')?.map((filterValue: any[], indexFilterValue: any) => {
          if (!(filterValue[0] && filterValue[1])) return null;
          return (
            <div
              key={indexFilterValue}
              className={'rounded-sm flex items-center gap-1 text-sm bg-slate-200/60 hover:bg-slate-200 whitespace-nowrap'}
            >
              <div className='pl-2 py-1'>{DataTable?.utilities?.[filterValue[0]]?.label}</div>
              <div>{masterOperators[filterValue[1]]}</div>
              <div>{`"${filterValue[2]}"`}</div>
              <XIcon
                className='mt-px h-full mx-1.5 cursor-pointer text-sm btn-delete'
                onClick={() => fmParams.setValue('filters', (prev: any[]) => prev.filter((_, indexFilter) => indexFilter != indexFilterValue))}
              />
            </div>
          )
        })}
      </div>
      {!noSearch && (
        <>
          <input
            ref={refSearchField}
            className='text-sm grow h-full sm:mr-2'
            placeholder="Search..."
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                fmParams.setValue('filters', (prev: any) => ([
                  ...(prev ?? []), [Object.values(DataTable.utilities ?? {})?.[0]?.name, 'LIKE', ShortFilter]
                ]));
                (event.target as any).value = '';
                setShortFilter(null);
              }
            }}
            onChange={(event) => setShortFilter((event.target as any).value)}
            onClick={(event) => setShortFilter((event.target as any).value)}
            onBlur={() => setTimeout(() => setShortFilter(null), 300)}
          />
          {Boolean(ShortFilter) && (
            <div className={`absolute z-1 bg-white/90 backdrop-blur-xs border rounded-lg top-[2.75rem] text-sm min-w-full max-w-sm py-1.5`}>
              {Object.values(DataTable.utilities ?? {}).map((utility, indexUtility) => {
                if (utility.noFilter) return null;
                return (
                  <div
                    onClick={() => {
                      if (refSearchField.current) refSearchField.current.value = "";
                      fmParams.setValue('filters', (prev: any) => ([...(prev ?? []), [utility.name, 'LIKE', ShortFilter]]));
                    }}
                    className="hover:bg-slate-100 px-3 py-1.5 truncate cursor-pointer"
                    key={indexUtility}
                  >{utility.label} ≅ {`"${ShortFilter ?? ''}"`}</div>
                )
              })}
            </div>
          )}
        </>
      )}
      {!noFilter && (
        <div
          className={cn("h-full aspect-square bg-gray-200 flex cursor-pointer", noSearch ? "rounded-lg" : "rounded-r")}
          onClick={() => {
            fmTmpParams.setValues(fmParams.values);
            fmParams.setShow(true);
            setVisibilityColumns(DataTable?.visibilityColumns ?? {});
          }}
        >
          <GearFineIcon weight="bold" className="m-auto text-gray-500" />
        </div>
      )}
      <Modal show={fmParams.show} toHide={() => fmParams.setShow(false)} noHeader ignoreClickOutside className="max-w-5xl">
        <div className={`grid grid-cols-10 divide-x pt-2`}>
          <div className="col-span-4 divide-y space-y-2 px-4">
            <div className="pb-2">
              <div className="flex items-center gap-1 pb-2">
                <FunnelIcon weight="fill" className="text-xl text-sky-500" />
                <div className="font-semibold font-roboto">Filter Data</div>
              </div>
              <AdvanceFilter fmTmpParams={fmTmpParams} utilities={DataTable.utilities ?? {}} />
            </div>
            <div className="pb-8">
              <div className="flex items-center gap-1 pb-2">
                <BookmarkSimpleIcon weight="fill" className="text-xl text-amber-400" />
                <div className="font-semibold font-roboto">Config Favorit</div>
              </div>
              <div className="text-sm">
                {FavFilters?.map((favFilter, indexFavFilter) => favFilter.action == 'rename' ? (
                  <div className="flex items-center mt-1" key={indexFavFilter}>
                    <input className="border-b border-gray-200 w-full h-6" placeholder="Buat config favorit..." autoFocus defaultValue={favFilter.label} />
                    <div
                      className="h-6 px-1 pt-1 rounded-md text-xs font-medium cursor-pointer hover:bg-slate-50 text-primary"
                      onClick={(event) => {
                        setFavFilters((prev) => {
                          delete prev[indexFavFilter].action;
                          const newLabel = ((event.target as HTMLDivElement).previousElementSibling as HTMLInputElement).value ?? '';
                          if (newLabel) prev[indexFavFilter].label = newLabel;
                          if (DataTable.id) localStorage.setItem(DataTable.id, JSON.stringify(prev));
                          return [...prev];
                        });
                      }}
                    >simpan</div>
                    <div
                      className="h-6 px-1 pt-1 rounded-md text-xs font-medium cursor-pointer hover:bg-slate-50 text-red-400"
                      onClick={() => {
                        setFavFilters((prev) => {
                          delete prev[indexFavFilter].action;
                          return prev.filter((newFavFilter) => newFavFilter.label);
                        });
                      }}
                    >batal</div>
                  </div>
                ) : (
                  <div
                    key={indexFavFilter}
                    className={`h-6 flex items-center gap-2 pr-1 relative ${favFilter.showAction ? 'bg-slate-200' : 'hover:bg-slate-100'}`}
                  >
                    <div
                      className="grow cursor-pointer"
                      onClick={() => {
                        fmTmpParams.setValues((prev) => ({ ...prev, filters: favFilter.filter ?? [], sortings: favFilter.sorting ?? [] }));
                        setVisibilityColumns((prev) => (Object.fromEntries(
                          Object.keys(prev).map((columnName) => ([columnName, Boolean((favFilter.visibility ?? {})[columnName])]))
                        )));
                      }}
                    >{favFilter?.label}</div>
                    <div
                      className={cn(`rounded-full aspect-square h-full flex text-gray-500`, { 'hover:bg-slate-200 hover:text-amber-400': !favFilter.showAction })}
                      onClick={() => {
                        setFavFilters((prev) => prev.map((ff, indexFf) => ({ ...ff, showAction: indexFf == indexFavFilter })));
                        function onHideAction() {
                          document.removeEventListener("click", onHideAction);
                          setFavFilters((prev) => prev.map((ff) => ({ ...ff, showAction: false })));
                        }
                        document.addEventListener("click", onHideAction);
                      }}
                    >
                      <DotsThreeOutlineIcon className="m-auto" weight="fill" />
                    </div>
                    {Boolean(favFilter.showAction) && (
                      <div className="absolute z-1 bg-white border overflow-hidden rounded-xl rounded-tr-none top-4 right-4 divide-y">
                        <div
                          className='flex items-center h-7 text-2xs gap-1.5 pl-2.5 pr-6 font-semibold cursor-pointer hover:bg-slate-50'
                          onClick={() => {
                            setFavFilters((prev) => prev.map((ff, indexFf) => ({
                              ...ff, showAction: false, action: indexFf == indexFavFilter ? 'rename' : undefined
                            })))
                          }}
                        >
                          <TextAaIcon weight="bold" className='text-sm' />
                          <div>Rename</div>
                        </div>
                        <div
                          className='flex items-center h-7 text-2xs gap-1.5 pl-2.5 pr-6 font-semibold cursor-pointer hover:bg-slate-50'
                          onClick={() => {
                            setFavFilters((prev) => prev.map((ff, indexFf) => ({
                              ...ff, showAction: false, action: indexFf == indexFavFilter ? 'sync' : undefined
                            })))
                          }}
                        >
                          <BookmarkSimpleIcon weight="bold" className='text-sm mt-px' />
                          <div>Simpan</div>
                        </div>
                        <div
                          className='flex items-center h-7 text-2xs gap-1.5 pl-2.5 pr-6 font-semibold cursor-pointer hover:bg-slate-50 text-red-500'
                          onClick={() => {
                            setFavFilters((prev) => prev.map((ff, indexFf) => ({
                              ...ff, showAction: false, action: indexFf == indexFavFilter ? 'delete' : undefined
                            })))
                          }}
                        >
                          <TrashSimpleIcon weight="bold" className='text-sm mt-px' />
                          <div>Hapus</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {!FavFilters?.find((ff) => ff.action == 'rename') && (
                  <div
                    className='flex justify-center items-center gap-1 bg-amber-50 text-amber-500 rounded-lg mt-2 px-2 py-1.5 cursor-pointer'
                    onClick={() => setFavFilters((prev) => ([...prev, {
                      action: 'rename',
                      filter: fmTmpParams.values?.filters,
                      sorting: fmTmpParams.values?.sortings,
                      visibility: VisibilityColumns
                    }]))}
                  >
                    <BookmarkSimpleIcon weight='bold' />
                    <span className='text-xs font-semibold'>Config Favorit Baru</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="col-span-3 px-4">
            <div className="flex items-center gap-1 pb-2">
              <FadersIcon weight="bold" className="text-xl text-emerald-600 rotate-90" />
              <div className="font-semibold font-roboto">Kolom ditampilkan</div>
            </div>
            <div className="text-sm">
              <div className="h-6 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Object.keys(VisibilityColumns).length == Object.values(VisibilityColumns).filter(Boolean).length}
                  onChange={(event) => (setVisibilityColumns((prev) => ({
                    ...Object.fromEntries(Object.entries(prev ?? {}).map(([name]) => ([name, Boolean(event.target.checked)])))
                  })))}
                />
                <div
                  className="cursor-pointer"
                  onClick={(event) => ((event.target as HTMLDivElement).parentElement?.querySelector('input')?.click())}
                >Semua</div>
              </div>
              {Object.entries(VisibilityColumns).map(([name, visibility], indexLabel) => (
                <div key={indexLabel} className="h-6 flex items-center gap-2">
                  <input
                    type="checkbox" checked={visibility}
                    onChange={(event) => setVisibilityColumns((prev) => ({ ...prev, [name]: Boolean(event.target.checked) }))}
                  />
                  <div
                    className="cursor-pointer"
                    onClick={(event) => ((event.target as HTMLDivElement).parentElement?.querySelector('input')?.click())}
                  >{DataTable.utilities?.[name]?.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-3 px-4">
            <div className="flex items-center gap-1 pb-2">
              <FunnelSimpleIcon weight="bold" className="text-xl text-purple-600" />
              <div className="font-semibold font-roboto">Urut Berdasarkan</div>
            </div>
            <div className="text-sm select-none">
              {Object.values(DataTable.utilities ?? {}).map((utility, indexLabel) => {
                const sortingIndex = fmTmpParams?.values?.sortings?.findIndex((s: string) => s?.replace(/^-/, '') == utility.name);
                const sortingVal = fmTmpParams?.values?.sortings?.[sortingIndex];
                const isDesc = sortingVal?.startsWith?.('-');
                return (
                  <div
                    key={indexLabel}
                    className="h-6 flex items-center rounded-md cursor-pointer hover:bg-slate-100"
                    onClick={() => {
                      fmTmpParams.setValues((prev) => {
                        const sortings = [...(prev.sortings ?? [])];
                        if (sortingVal) {
                          if (isDesc) {
                            if (sortings[sortingIndex]) sortings[sortingIndex] = utility.name; // <-- set as asc
                            else sortings.push(utility.name);
                          } else if (sortings[sortingIndex]) sortings.splice(sortingIndex, 1); // <-- clear
                        } else {
                          if (sortings[sortingIndex]) sortings[sortingIndex] = `-${utility.name}`; // <-- set as desc
                          else sortings.push(`-${utility.name}`);
                        }
                        return ({ ...prev, sortings });
                      })
                    }}
                  >
                    {/* <div>&darr; &uarr;</div>
                    <div>&#129061; &#129063;</div>
                    <div>&#129057; &#129059;</div> */}
                    <div className={cn({ "text-slate-400": !(sortingVal && isDesc) })}>&#129057;</div>
                    <div className={cn({ "text-slate-400": !(sortingVal && !isDesc) })}>&#129063;</div>
                    <div className="ml-2.5">{utility?.label ?? utility?.name}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className="pt-3 px-4">
          <div className="flex border-t py-2">
            <div className="flex">
              <div className="btn mr-2" onClick={() => {
                setDataTable((prev) => ({ ...(prev ?? {}), visibilityColumns: VisibilityColumns }));
                fmParams.setValues(fmTmpParams.values);
                fmParams.setShow(false);
              }}>Terapkan</div>
              <div
                onClick={() => fmParams.setShow(false)}
                className="btn-flat font-semibold hover:text-primary hover:bg-primary/5"
              >Batal</div>
            </div>
          </div>
        </div>
      </Modal>
      <Confirm
        show={Boolean(FavFilters?.find((ff) => ff.action == 'sync'))}
        toHide={() => setFavFilters((prev) => prev.map((ff) => ({ ...ff, action: undefined })))}
        onApproved={() => {
          setFavFilters((prev) => {
            const newFavFilters = (prev.map((ff) => {
              if (ff.action == 'sync') {
                ff.filter = fmTmpParams.values?.filters;
                ff.sorting = fmTmpParams.values?.sortings;
                ff.visibility = VisibilityColumns;
              }
              return ff;
            }));
            if (DataTable.id) localStorage.setItem(DataTable.id, JSON.stringify(newFavFilters));
            return newFavFilters;
          });
        }}
        question="Anda yakin ingin menyimpan config yang saat ini aktif ke favorit ini?"
      />
      <Confirm
        show={Boolean(FavFilters?.find((ff) => ff.action == 'delete'))}
        toHide={() => setFavFilters((prev) => prev.map((ff) => ({ ...ff, action: undefined })))}
        onApproved={() => {
          setFavFilters((prev) => {
            const newFavFilters = (prev.filter((ff) => ff.action != 'delete'));
            if (DataTable.id) localStorage.setItem(DataTable.id, JSON.stringify(newFavFilters));
            return newFavFilters;
          });
        }}
        question="Anda yakin ingin menghapus config favorit ini?"
      />
    </div>
  )
}



function AdvanceFilter({ utilities, fmTmpParams }: {
  utilities: Record<string, typeUtilityTable>;
  fmTmpParams: ReturnType<typeof useFormManager<any>>;
}) {
  return (
    <table className='text-sm w-full [&>tbody>tr>td]:pb-2'>
      <tbody>
        {(fmTmpParams.values.filters as any[])?.map((filter, indexFilter) => (
          <tr key={indexFilter}>
            <td>
              <select
                value={filter?.[0]}
                onChange={(event) => {
                  fmTmpParams.setValue('filters', (prev: any) => {
                    prev[indexFilter] = [event.target.value, prev?.[indexFilter]?.[1], prev?.[indexFilter]?.[2]];
                    return [...prev];
                  });
                }}
                className='appearance-none capitalize invalid:text-gray-500 w-full h-(--h) border-gray-300 border px-2 rounded-l-md sm:min-w-16'
                required
              >
                {Object.values(utilities).map((utility, indexPt) => (Boolean(!utility.noFilter && utility.name) && (
                  <option key={indexPt} value={utility.name}>{utility.label ?? utility.name}</option>
                )))}
              </select>
            </td>
            <td>
              <select
                value={filter?.[1]}
                onChange={(event) => {
                  fmTmpParams.setValue('filters', (prev: any) => {
                    prev[indexFilter] = [prev?.[indexFilter]?.[0], event.target.value, prev?.[indexFilter]?.[2]];
                    return [...prev];
                  });
                }}
                className='appearance-none invalid:text-gray-500 w-full h-(--h) border-gray-300 border-y px-2 text-center'
                required
              >
                {Object.entries(masterOperators).map(([value, label]) => (<option key={value} value={value}>{label}</option>))}
              </select>
            </td>
            <td>
              <div className='[&_.input-form]:rounded-none [&_.input-form]:border-r-0'>
                <Input
                  noLabel autoFocus
                  value={filter?.[2]}
                  onChange={(event) => {
                    fmTmpParams.setValue('filters', (prev: any) => {
                      prev[indexFilter] = [prev?.[indexFilter]?.[0], prev?.[indexFilter]?.[1], event.target.value]
                      return [...prev]
                    })
                  }}
                  placeholder='Parameter Filter'
                />
              </div>
            </td>
            <td>
              <div
                className='h-(--h) px-2 flex border rounded-r-md text-gray-600 cursor-pointer hover:text-red-500'
                onClick={() => {
                  setTimeout(() => {
                    fmTmpParams.setValue('filters', (prev: any[]) => prev.filter((_, indexRmFilter) => indexRmFilter != indexFilter));
                  }, 0);
                }}
              ><TrashIcon className='text-base m-auto' weight='bold' /></div>
            </td>
          </tr>
        ))}
        {Boolean(Object.keys(utilities)[0]) && (
          <tr>
            <td colSpan={4}>
              <div
                className='flex justify-center items-center gap-1 bg-sky-50 text-sky-500 rounded-lg px-2 py-1.5 cursor-pointer'
                onClick={() => fmTmpParams.setValue('filters', (prev: any) => ([
                  ...(prev ?? []), [Object.keys(utilities)[0], 'LIKE', '']
                ]))}
              >
                <PlusIcon weight='bold' />
                <span className='text-xs font-semibold'>Tambah Filter Baru</span>
              </div>
            </td>
          </tr>
        )}
      </tbody>
    </table >
  )
}