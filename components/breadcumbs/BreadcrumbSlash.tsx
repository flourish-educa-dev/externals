'use client'

import Link from 'next/link';
import { cn } from '../../utils/fe';
import { Fragment, ReactNode } from 'react';
import { CaretRightIcon } from '@phosphor-icons/react/dist/ssr/CaretRight';



export type typeBreadcumbItems = Array<{ url: string, label: ReactNode }>



export default function BreadcrumbSlash({
  items,
  className,
  title
}: {
  items: typeBreadcumbItems;
  className?: string;
  title?: ReactNode;
}) {
  return (
    <div className={cn('capitalize font-roboto', className)}>
      <div className="flex items-center text-xs tracking-wider x-breadcumb-nav mb-1">
        {items?.map((navigation, indexNavigation) => {
          if (((indexNavigation + 1) < items.length)) return (<Fragment key={indexNavigation}>
            <Link href={navigation.url}>{navigation?.label}</Link>
            <CaretRightIcon className='w-6 text-gray-500' />
          </Fragment>)
          return (<div key={indexNavigation}>{navigation?.label}</div>)
        })}
      </div>
      <div className="text-2xl font-bold truncate tracking-wide x-breadcumb-title">{title ?? (items.slice(-1).pop())?.label}</div>
    </div>
  )
}