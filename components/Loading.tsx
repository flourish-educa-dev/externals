'use client'
import { HouseIcon, SpinnerIcon, ArrowLeftIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { CSSProperties, ReactNode } from 'react'
import fe, { cn } from '../utils/fe';

export default function Loading({ style, className, statusCode, bottomElement, hideHomeLink }: {
  style?: CSSProperties;
  className?: string;
  statusCode?: number;
  bottomElement?: ReactNode;
  hideHomeLink?: boolean;
}) {
  const isError = Boolean(statusCode && statusCode != 202);

  return (
    <div className={cn(`h-full flex items-center justify-center text-slate-800 px-4`, className)} style={style}>
      <div className={'flex flex-col items-center text-center gap-4 max-w-md'}>
        {isError ? (
          <>
            <div className='text-sm text-slate-700'>
              <span className='font-semibold text-slate-900'>{statusCode}</span>
              <span className='mx-2 text-slate-300'>|</span>
              <span>{(fe.errorMessages as any)[statusCode!] ?? 'Server error!'}</span>
            </div>
            {!hideHomeLink && (
              <Link href="/" className='flex items-center text-xs gap-1.5 underline'>
                <ArrowLeftIcon weight='bold' className='text-xs' />
                <span>Kembali ke Home</span>
              </Link>
            )}
          </>
        ) : (<>
          <SpinnerIcon className='animate-spin text-3xl z-[-1] mx-auto' />
          <div className='ml-3 mt-3 tracking-wider text-sm'>Loading...</div>
        </>)}
        {bottomElement}
      </div>
    </div>
  )
}
