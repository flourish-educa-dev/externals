'use client'
import { SpinnerIcon } from '@phosphor-icons/react'
import { CSSProperties, ReactNode } from 'react'
import fe, { cn } from '../utils/fe';

export default function Loading({ style, className, statusCode, bottomElement }: {
  style?: CSSProperties;
  className?: string;
  statusCode?: number;
  bottomElement?: ReactNode;
}) {
  return (
    <div className={cn(`h-full flex items-center justify-center text-slate-800`, className)} style={style}>
      <div>
        {(statusCode && statusCode != 202) ? (
          <div>{statusCode} | {(fe.errorMessages as any)[statusCode] ?? 'Server error!'}</div>
        ) : (<>
          <SpinnerIcon className='animate-spin text-3xl z-[-1] mx-auto' />
          <div className='ml-3 mt-3 tracking-wider text-sm'>Loading...</div>
        </>)}
        {bottomElement}
      </div>
    </div>
  )
}
