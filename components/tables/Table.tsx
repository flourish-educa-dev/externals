'use client'

import { DetailedHTMLProps, Dispatch, HTMLAttributes, isValidElement, ReactNode, SetStateAction, TdHTMLAttributes, ThHTMLAttributes, useEffect, useState, Children, cloneElement, useRef, MouseEvent } from 'react'
import Confirm from '../popups/Confirm';
import { ArrowClockwiseIcon, CheckSquareIcon, DotsThreeVerticalIcon, InfoIcon, PencilIcon, TrashSimpleIcon } from '@phosphor-icons/react';
import { toast } from 'react-toastify';
import Loading from '../Loading';
import Pagination from './Pagination';
import ShortActionMenu, { onClickShortAction, typeShortActionState } from './ShortAction';
import BulkAction from './BulkAction';
import client, { useFormManager } from '../../utils/client';
import { api, cn } from '../../utils/fe';
import { typeInputType } from '../inputs/_types/input';

export interface typeUtilityTable {
  noFilter?: boolean;
  noSorting?: boolean;
  name?: string;
  label?: ReactNode;
  type?: typeInputType;
  selectConfig?: {
    options?: Array<string | number | { label: ReactNode; value: any }>;
    optionFromApi?: {
      primaryKey?: string;
      url: string;
      render: (data: Record<string, any>[]) => ({ label: ReactNode; value: string | number }[]);
    };
    onSearch?: (value: string) => any;
    noSearch?: boolean;
    noUnset?: boolean;
  };
}

export interface typeDataTable {
  id?: string;
  data?: Array<Record<string, any> | ReactNode>;
  rowSelecteds?: Array<Record<string, any> | ReactNode>;
  rowWillDeleteds?: Array<Record<string, any> | ReactNode>;
  statusCode?: number;
  loadDataTable?: () => any;
  visibilityColumns?: Record<string, boolean>;
  utilities?: Record<string, typeUtilityTable>;
  paginate?: {
    page?: number;
    per_page?: number;
    total?: number;
    total_pages?: number;
  }
}

export interface typePrototypeTable {
  name: '#actions' | '#numRow' | (string & {});
  render?: ((dataRow: any, numRow?: number) => ReactNode);
  label?: ReactNode;
  th?: DetailedHTMLProps<ThHTMLAttributes<any>, any>;
  td?: DetailedHTMLProps<TdHTMLAttributes<any>, any>;
  utility?: typeUtilityTable;
  hide?: boolean;
}

export interface typeSingleActionTable {
  onClick?: (dataRow: any) => any;
  href?: string | ((dataRow: any) => string);
  icon?: ReactNode;
  label?: (string & {}) | 'pilih' | 'hapus' | 'edit' | 'detail';
  className?: string;
  hide?: boolean | ((dataRow: any) => boolean);
}

export interface typeBulkActionTable {
  onClick?: (dataRows: any[]) => any;
  href?: string | ((dataRows: any[]) => string);
  icon?: ReactNode;
  label?: (string & {}) | 'hapus';
  className?: string;
  hide?: boolean;
}

export interface typePropsTable {
  prototypeTable: typePrototypeTable[];
  trProps?: Omit<DetailedHTMLProps<HTMLAttributes<HTMLTableRowElement>, HTMLTableRowElement>, 'onClick'> & {
    onClick?: (e: MouseEvent<HTMLTableRowElement, any>, data: any) => any
  };
  actionsSingle?: typeSingleActionTable[];
  actionsBulk?: typeBulkActionTable[];
  stateDataTable?: [typeDataTable, Dispatch<SetStateAction<typeDataTable>>];
  url?: string;
  onFailedLoad?: (resJson: any) => any;
  fmParams?: ReturnType<typeof useFormManager<any>>;
  primaryKey?: string;
  className?: string;
  classNameActionSingle?: string;
  classNameActionBulk?: string;
  onDelete?: (onSuccess: (noReload?: boolean) => any) => any;
  noHeader?: boolean;
  noInfo?: boolean;
  noPerPage?: boolean;
  noPagination?: boolean;
  noTooltip?: boolean;
  /**
   * Visual layout style of the table:
   * - `striped` (default): Standard table with horizontal lines and hover effects.
   * - `carded`: Floating card-style rows with shadows and borders.
   * - `grided`: 12-column CSS Grid display (automatically hides table header).
   * - `plain`: Plain table without default striped/carded/grided styling.
   * - `just-loader`: Renders loader state only, omitting the `<table>` element entirely.
   */
  variant?: 'striped' | 'carded' | 'grided' | 'plain' | 'just-loader';
  // id?: string;
}

export default function Table({
  prototypeTable,
  trProps,
  actionsSingle,
  actionsBulk,
  stateDataTable,
  url,
  onFailedLoad,
  fmParams,
  primaryKey = "id",
  className,
  onDelete,
  classNameActionSingle,
  classNameActionBulk,
  noHeader,
  noInfo,
  noPerPage,
  noPagination,
  noTooltip,
  variant,
}: typePropsTable) {
  const ScreenWidth = client.getScreenWidth();
  const [DataTable, setDataTable] = stateDataTable ?? useState<typeDataTable>({});
  const [ShortAction, setShortAction] = useState<typeShortActionState & { indexItem: number; }>({ y: 0, x: 0, indexItem: -1, show: false });
  const refShortAction = useRef<HTMLDivElement>(null);
  if (!fmParams) fmParams = useFormManager();



  /**
   * Function Handler
   */
  function loadDataTable() {
    if (url) {
      setDataTable((prev) => ({ ...prev, statusCode: 202 }));
      api({ url, objParams: fmParams?.values ?? {} }).then(async (res) => {
        if (![200, 202].includes(res.status)) {
          const isJson = res.headers.get("content-type")?.includes("application/json");
          const resVal = await (isJson ? res.json() : res.text());
          if (onFailedLoad) onFailedLoad(resVal);
          else toast.error(resVal?.message || 'Gagal load data!');
          setDataTable((prev) => ({ ...prev, statusCode: res.status }));
        } else {
          let { data, paginate } = await res.json();
          if (!paginate) paginate = { page: 1, per_page: 10, total: 0, total_pages: 1 };
          if (!data) data = [];
          if (paginate.total > 0 && data.length === 0 && (Number(fmParams?.values?.page) || 1) > 1) {
            fmParams?.setValue('page', 1);
            return;
          }
          setDataTable((prev) => ({ ...prev, rowSelecteds: [], data: data, paginate, statusCode: res.status }));
        }
      });
    }
  }

  function handleDelete() {
    if (onDelete) {
      onDelete((noReload) => {
        setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: [] }));
        if (!noReload) loadDataTable();
      });
    } else if (url) {
      api({
        method: 'DELETE', url,
        body: { ids: DataTable.rowWillDeleteds?.map((sr: any) => isValidElement(sr) ? sr.key : sr[primaryKey])?.filter(Boolean)?.join(',') }
      }).then(async (res) => {
        const { message } = await res.json();
        if (res.status == 200) {
          setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: [] }));
          loadDataTable();
          toast.success(message ?? 'Berhasil!');
        } else {
          toast.error(message ?? 'Gagal menghapus data!')
        }
      });
    } else setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: [] }));
  };



  /**
   * useEffect
   */
  useEffect(() => {
    const timeout = setTimeout(loadDataTable, 300);
    return () => clearTimeout(timeout);
  }, [url, fmParams?.values]);



  useEffect(() => {
    setDataTable((prev) => {
      const visibilityColumns: Record<string, any> = {};
      const utilities = { ...(prev.utilities ?? {}) };
      for (const pt of prototypeTable) {
        if (pt.name) {
          if (!pt.hide) visibilityColumns[pt.name] = prev?.visibilityColumns?.[pt.name] ?? true;
          utilities[pt.name] = { name: pt.name, label: pt.label, ...(pt.utility ?? {}) };
        }
      }

      const changeVisibility = Object.keys(visibilityColumns).join(',') !== Object.keys(prev.visibilityColumns ?? {}).join(',');
      const changeUtility = Object.keys(utilities).join(',') !== Object.keys(prev.utilities ?? {}).join(',');
      if (changeVisibility || changeUtility) return ({ ...prev, utilities, loadDataTable, visibilityColumns });
      return prev;
    });
  }, [prototypeTable]);



  /**
   * Shorthand var
   */
  const defaultActionIcon = (label?: string) => {
    if (label === 'pilih') return <CheckSquareIcon weight="bold" className='text-base' />;
    if (label === 'hapus') return <TrashSimpleIcon weight="bold" className='text-base' />;
    if (label === 'edit') return <PencilIcon weight="bold" className='text-base' />;
    if (label === 'detail') return <InfoIcon weight="bold" className='text-base' />;
    return undefined;
  };

  const actsSingle = actionsSingle?.map((act) => ({
    icon: defaultActionIcon(act.label),
    ...act
  }))?.filter((act) => act.hide !== true) ?? [];

  const actsBulk = actionsBulk?.map((act) => ({
    icon: defaultActionIcon(act.label),
    ...act
  }))?.filter((act) => act.hide !== true) ?? [];

  const canBulk = actsBulk.length > 0;
  const prototypes = prototypeTable.map(({ td, th, ...pt }) => ({
    ...(pt.name == '#actions' ? {
      utility: { noFilter: true, noSorting: true },
      th: { className: 'max-sm:hidden w-0 py-0', ...(th ?? {}) },
      td: { className: 'max-sm:hidden w-0 py-0', ...(td ?? {}) },
    } : (pt.name == '#numRow') ? {
      label: 'No.',
      utility: { noFilter: true, noSorting: true },
      th: { className: 'max-sm:hidden pr-1 w-0', ...(th ?? {}) },
      td: { className: 'max-sm:hidden pr-1 py-0', ...(td ?? {}) },
      render: (_: any, no: any) => (<span className='text-gray-500 text-xs'>{`#${no}`}</span>),
    } : { td, th }),
    ...pt
  })).filter((pt) => (!pt.hide && pt.name));
  const isAllPerPage = fmParams?.values?.per_page === 'all';
  const perPage = fmParams?.values?.per_page ?? 50;
  const currentPage = fmParams?.values?.page ?? 1;
  const dataPaginateds = (url || !fmParams?.values?.per_page || isAllPerPage) ? DataTable.data :
    DataTable.data?.filter((_, indexDR) => ((indexDR >= (Number(perPage) * (Number(currentPage) - 1))) && (indexDR < (Number(perPage) * Number(currentPage)))));
  const rowOffset = isAllPerPage ? 0 : ((Number(fmParams?.values?.page) || 1) - 1) * (Number(fmParams?.values?.per_page) || 10);
  let rowNumber = 0;

  const activeRow = (ShortAction.show && ShortAction.indexItem >= 0) ? dataPaginateds?.[ShortAction.indexItem] : null;

  const evaluatedSingleActions = actsSingle
    .map(({ href, onClick, hide, ...act }) => {
      const isHidden = typeof hide === 'function' ? hide(activeRow) : hide;
      const resolvedHref = typeof href === 'function' ? (activeRow ? href(activeRow) : undefined) : href;
      return {
        ...act,
        hide: isHidden,
        href: resolvedHref,
        onClick: () => {
          if (onClick) onClick(activeRow);
          else if (act.label === 'pilih') setDataTable((prev) => ({ ...prev, rowSelecteds: activeRow ? [activeRow] : [] }));
          else if (act.label === 'hapus') setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: activeRow ? [activeRow] : [] }));
        }
      };
    })
    .filter((act) => !act.hide);



  /**
   * Local Component
   */
  const BtnAction = ({ indexDataRow, isSelected, dataRow, children, primaryValue }: any) => (
    <span className='flex items-center'>
      {children}
      {(!!DataTable.rowSelecteds?.length ? (
        <span className='h-7 w-7 shrink-0 flex items-center justify-center'>
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => {
              setDataTable((prev) => {
                const newrowSelecteds = (prev.rowSelecteds ?? []).filter((rowSelected: any) => (rowSelected?.[primaryKey] != primaryValue));
                if (!isSelected) newrowSelecteds.push(dataRow);
                return { ...prev, rowSelecteds: newrowSelecteds };
              })
            }}
          />
        </span>
      ) : (
        <span
          className={`h-7 w-7 shrink-0 flex items-center justify-center rounded-full ${ShortAction?.show && ShortAction?.indexItem == indexDataRow ? 'bg-sky-100' : 'cursor-pointer hover:bg-sky-100'}`}
          onClick={(event) => {
            const btnElement = event.currentTarget;
            if (!btnElement) return;
            // setShortAction((prev) => {
            //   if (prev?.show && prev?.indexItem === indexDataRow) return { ...prev, show: false };
            //   return { ...onClickShortAction(refShortAction, btnElement), indexItem: indexDataRow }
            // });
            setShortAction({ ...onClickShortAction(refShortAction, btnElement), indexItem: indexDataRow });
          }}>
          <DotsThreeVerticalIcon weight='bold' className='text-black' />
        </span>
      ))}
    </span>
  );



  /**
   * Rendered JSX
   */
  return (
    <>
      {variant != 'just-loader' && (<>
        {/* Main Table */}
        <table className={cn(`table table-${(variant ?? 'striped')}`, className)}>
          {!(noHeader ?? ((variant == 'grided') || (ScreenWidth <= 640))) && (<thead>
            <tr>
              {prototypes?.map((col, indexCol) => {
                const sortingVal = fmParams?.values?.sortings?.[0];
                const isCurrentCol = sortingVal?.replace(/^-/, '') == col.name;
                const isDesc = sortingVal?.startsWith?.('-');
                return (
                  <th
                    {...col.th}
                    key={indexCol}
                    className={cn(
                      {
                        [isDesc ? 'table-sorting-desc' : 'table-sorting-asc']: isCurrentCol,
                        'table-sorting-enabled': !col?.utility?.noSorting
                      },
                      col.th?.className
                    )}
                    onClick={(e) => {
                      col.th?.onClick?.(e);
                      if (col?.utility?.noSorting) return null;
                      fmParams.setValues((prev: any) => {
                        let sortings = [...(prev?.sortings ?? [])];
                        if (isCurrentCol) {
                          if (isDesc) sortings[0] = col.name; // <-- set as asc
                          else if (sortings[0]) sortings = []; // <-- clear
                        } else sortings[0] = `-${col.name}`; // <-- set as desc
                        return ({ ...prev, sortings });
                      });
                    }}
                  >
                    {(col.name == '#actions' && canBulk && !!DataTable.rowSelecteds?.length) && (
                      <span key={'#actions'} className='w-7 shrink-0 flex justify-center items-center'>
                        <input
                          type="checkbox"
                          checked={Boolean(DataTable.rowSelecteds?.length && DataTable.rowSelecteds?.length == dataPaginateds?.length)}
                          onChange={(event) => setDataTable((prev) => ({ ...(prev), rowSelecteds: event.target.checked ? (dataPaginateds ?? []) : [] }))}
                        />
                      </span>
                    )}
                    {col.label}
                  </th>
                );
              })}
            </tr>
          </thead>)}
          <tbody>
            {((!DataTable?.statusCode || DataTable?.statusCode == 200) && dataPaginateds?.length) ? (
              dataPaginateds?.map((dataRow: any, indexDataRow) => {
                if (isValidElement(dataRow)) {
                  const replaceActionNode = (node: any): any => {
                    if (!isValidElement(node)) return node;
                    if ((node.props as any)?.className?.includes('x-action')) return (
                      <BtnAction
                        key={node.key}
                        indexDataRow={indexDataRow}
                        isSelected={false}
                        dataRow={dataRow}
                        primaryValue={null}
                      >{(node.props as any).children}</BtnAction>
                    );
                    if (!(node.props as any)?.children) return node
                    return cloneElement(node as any, {}, Children.map((node.props as any).children, replaceActionNode));
                  };
                  return cloneElement(dataRow, { key: indexDataRow } as any, Children.map((dataRow as any).props.children, replaceActionNode));
                }
                rowNumber++;
                const primaryValue = dataRow?.[primaryKey];
                const isSelected = (DataTable.rowSelecteds ?? []).findIndex((sr: any) => ((isValidElement(sr) ? sr.key : sr[primaryKey]) == primaryValue)) >= 0;
                return (
                  <tr
                    key={indexDataRow}
                    {...trProps}
                    onClick={(e) => trProps?.onClick?.(e, dataRow)}
                    className={cn({ 'bg-slate-100': isSelected || (ShortAction?.show && ShortAction?.indexItem == indexDataRow) }, trProps?.className)}
                  >
                    {/* row body table */}
                    {prototypes?.map((col, indexCol) => (
                      <td
                        key={indexCol}
                        {...(col.td ?? {})}
                        className={cn({ 'prevent-show': col.name == '#actions' }, col.td?.className)}
                        title={col.td?.title ?? (col.name == '#actions' ? '#actions' : undefined)}
                        onMouseEnter={(e: any) => {
                          col.td?.onMouseEnter?.(e);
                          if (!noTooltip && !e.target.title) e.target.title = e.currentTarget.innerText;
                        }}
                      >
                        {col.name == '#actions' ? (
                          <BtnAction
                            indexDataRow={indexDataRow}
                            isSelected={isSelected}
                            dataRow={dataRow}
                            primaryValue={primaryValue}
                          >
                            {(col?.render?.(dataRow, rowOffset + rowNumber))}
                          </BtnAction>
                        ) : (
                          col.render
                            ? (col?.render?.(dataRow, rowOffset + rowNumber))
                            : <span>{dataRow[col?.name]}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              <tr className='empty-row col-span-full'>
                <td colSpan={(prototypes?.length ?? 0) + 1} className="text-center text-gray-500 pt-18 pb-28">
                  {(DataTable?.statusCode == 202) ? (
                    <Loading className='h-full' />
                  ) : (!DataTable?.statusCode || DataTable?.statusCode == 200) ? (
                    'Data Kosong'
                  ) : (<>
                    <div className='text-sm'>Terjadi kesalahan saat load data</div>
                    <div className='btn-flat bg-slate-100 h-8 mt-4' onClick={loadDataTable}>
                      <ArrowClockwiseIcon weight='bold' className='text-sm' />
                      <span>Reload</span>
                    </div>
                  </>)}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {!noPagination && (<Pagination paginate={DataTable.paginate} fm={fmParams} noPerPage={noPerPage} noInfo={noInfo} className='mt-2' />)}

        {/* Short Action */}
        <ShortActionMenu
          ref={refShortAction}
          stateShortAction={[ShortAction, setShortAction] as any}
          actions={evaluatedSingleActions}
          className={classNameActionSingle}
        />
      </>)}

      {/* Bulk Actions */}
      {!!actsBulk.length && (
        <BulkAction
          DataTable={DataTable}
          setDataTable={setDataTable}
          actions={actsBulk}
          classNameActionBulk={classNameActionBulk}
        />
      )}

      {/* Action Delete */}
      <Confirm
        show={Boolean(DataTable.rowWillDeleteds?.length)}
        toHide={() => setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: [] }))}
        onApproved={handleDelete}
        question={`${DataTable.rowWillDeleteds?.length} baris data terpilih akan dihapus. Apakah anda yakin ingin melakukan hal ini?`}
      />
    </>
  )
}