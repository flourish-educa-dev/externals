'use cleint'

import { CaretLeftIcon, CaretRightIcon, DotsThreeIcon } from '@phosphor-icons/react';
import { useFormManager } from '../../utils/client';
import { cn } from '../../utils/fe';
import { typeDataTable } from './Table';


// Adjust grid cols
export default function Pagination({
  fm, paginate, noPerPage, noInfo, className, perPages
}: {
  fm: ReturnType<typeof useFormManager<any>>;
  paginate?: typeDataTable["paginate"];
  noPerPage?: boolean;
  noInfo?: boolean;
  className?: string;
  perPages?: number[];
}) {


  function onChangePage(newPage: number) {
    if ((paginate?.page ?? 1) != newPage) fm?.setValues((prev: any) => ({ ...prev, page: newPage }));
  }

  const totalItem = paginate?.total ?? 0;
  const isAll = (paginate?.per_page as any) === 'all' || fm?.values?.per_page === 'all';
  const perPage = paginate?.per_page ?? 50;
  const currentPage = paginate?.page ?? 1;
  const prevPage = currentPage - 1;
  const nextPage = currentPage + 1;
  const perPageNum = isAll ? totalItem : (Number(perPage) || 50);
  const lastPage = isAll ? 1 : (Math.ceil(totalItem / perPageNum) || 1);
  const offset = isAll ? 0 : (perPageNum * (currentPage > 0 ? currentPage - 1 : 0));

  let cnItem = `inline-flex items-center justify-center rounded-md ring-offset-background transition-colors`;
  cnItem += ` hover:bg-gray-100 h-8 cursor-pointer aspect-square`;
  return (
    <div className={cn("grid sm:grid-cols-[1fr_1fr] lg:grid-cols-[1fr_auto_1fr] items-center text-xs x-pagination", className)}>
      <div className="lg:order-3">
        {!noInfo && (
          <div className="whitespace-nowrap flex items-center lg:justify-end gap-1">
            Menampilkan {totalItem === 0 ? 0 : offset + 1} hingga {isAll ? totalItem : Math.min(offset + perPageNum, totalItem)} dari {totalItem} data
          </div>
        )}
      </div>
      <div className="lg:order-1">
        {!(noPerPage) && (
          <div className='flex sm:justify-end lg:justify-start items-baseline max-sm:mb-2'>
            <div>Limitasi item: </div>
            <select value={perPage}
              onChange={(e) => { fm?.setValues((prev: any) => ({ ...prev, page: 1, per_page: e.target.value })); }}
              className="font-medium cursor-pointer hover:bg-gray-100 rounded-md pl-2 py-1"
            >{(perPages ?? [50, 100, 500, 1000, 'all']).map((count) => (<option key={count} className="pl-0" value={count}>{count == 'all' ? 'Semua' : `${count} Data`}</option>))}</select>
          </div>
        )}
      </div>
      <div className="lg:order-2">
        {(lastPage > 1) && (
          <ul className="flex flex-row lg:justify-center items-center gap-1 font-medium whitespace-nowrap">
            {prevPage >= 1 && (<div className={cnItem} onClick={() => onChangePage(prevPage)}><CaretLeftIcon /></div>)}

            {prevPage > 1 && nextPage < lastPage && (<div className={cnItem} onClick={() => onChangePage(1)}>1</div>)}
            {prevPage > 2 && (
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center">
                <DotsThreeIcon weight='bold' />
                <span className="sr-only">Selebihnya</span>
              </span>
            )}

            {(prevPage - 1) > 1 && nextPage > lastPage && (<div className={cnItem} onClick={() => onChangePage(prevPage - 1)}>{prevPage - 2}</div>)}
            {prevPage > 1 && nextPage >= lastPage && (<div className={cnItem} onClick={() => onChangePage(prevPage - 1)}>{prevPage - 1}</div>)}

            {prevPage >= 1 && (<div className={cn(cnItem, { border: prevPage == currentPage })} onClick={() => onChangePage(prevPage)}>{prevPage}</div>)}
            <div className={cn(cnItem, "border")}>{currentPage}</div>
            {nextPage <= lastPage && (<div className={cn(cnItem, { border: nextPage == currentPage })} onClick={() => onChangePage(nextPage)}>{nextPage}</div>)}

            {nextPage < lastPage && prevPage <= 1 && (<div className={cnItem} onClick={() => onChangePage(nextPage + 1)}>{nextPage + 1}</div>)}
            {(nextPage + 1) < lastPage && prevPage < 1 && (<div className={cnItem} onClick={() => onChangePage(nextPage + 1)}>{nextPage + 2}</div>)}

            {nextPage < (lastPage - 1) && (
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center">
                <DotsThreeIcon weight="bold" />
                <span className="sr-only">Selebihnya</span>
              </span>
            )}
            {nextPage < lastPage && prevPage > 1 && (
              <div className={cn(cnItem, { border: lastPage == currentPage })} onClick={() => onChangePage(lastPage)}>{lastPage}</div>
            )}

            {nextPage <= lastPage && (<div className={cnItem} onClick={() => onChangePage(nextPage)}><CaretRightIcon /></div>)}
          </ul>
        )}
      </div>
    </div>
  )
}
