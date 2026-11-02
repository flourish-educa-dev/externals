'use client'

import { Dispatch, SetStateAction } from 'react';
import Link from 'next/link';
import { cn } from '../../utils/fe';
import { typeBulkActionTable, typeDataTable } from './Table';

export interface BulkActionProps {
  DataTable: typeDataTable;
  setDataTable: Dispatch<SetStateAction<typeDataTable>>;
  actions: typeBulkActionTable[];
  classNameActionBulk?: string;
  noCancel?: boolean;
}

export default function BulkAction({
  DataTable,
  setDataTable,
  actions,
  classNameActionBulk,
  noCancel,
}: BulkActionProps) {
  return (
    <div className={cn(
      'fixed whitespace-nowrap overflow-auto z-[-1] bottom-14 sm:bottom-4 left-1/2 -translate-1/2 max-w-7xl w-[calc(100vw-1rem)] sm:w-xl h-[3rem] opacity-0 duration-200',
      'shadow-2xl shadow-gray-950 bg-gray-950 text-white/80 font-medium px-6 text-xs flex items-center rounded-lg',
      { 'opacity-100 z-10': DataTable.rowSelecteds?.length },
      classNameActionBulk
    )}>
      {!!DataTable.rowSelecteds?.length && (<>
        <div className='border-r pr-4 mr-2 text-white'>{DataTable.rowSelecteds?.length} <span className='max-sm:hidden'>Item</span> terpilih</div>

        {actions?.map((act, indexAct) => {
          if (act.hide) return null;
          const Tag = act.href ? Link : 'div';
          return (
            <Tag
              key={indexAct}
              onClick={() => {
                if (act.onClick) act.onClick?.(DataTable.rowSelecteds ?? []);
                else if (act.label === 'hapus' || act.label === 'delete') setDataTable((prev) => ({ ...(prev ?? {}), rowWillDeleteds: DataTable.rowSelecteds ?? [] }))
              }}
              href={typeof act.href == 'function' ? act.href?.(DataTable.rowSelecteds ?? []) : act.href as any}
              className={cn('flex items-center gap-1 mx-1 sm:mx-2.5 cursor-pointer hover:text-secondary', act.className)}
            >{act.icon}<div>{act.label}</div></Tag>
          );
        })}
        {!noCancel && (
          <div className='ml-auto'>
            <div
              className='text-red-500 tracking-wider font-semibold cursor-pointer hover:text-red-500/90'
              onClick={() => setDataTable((prev) => ({ ...prev, rowSelecteds: [] }))}
            >Batal</div>
          </div>
        )}
      </>)}
    </div>
  );
}
