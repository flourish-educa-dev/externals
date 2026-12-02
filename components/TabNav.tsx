import { MouseEvent, ReactNode } from 'react'
import { UrlObject } from 'url';
import { cn } from '../utils/fe';
import Link from 'next/link';

interface typeTabNavProps {
  navigations: Array<{
    label: ReactNode;
    href?: string | UrlObject;
    onClick?: (event: MouseEvent) => any;
    isActive?: boolean;
    className?: string;
    replace?: boolean;
  }>;
  rightElement?: ReactNode;
  className?: string;
  variant?: 'auto' | 'pill' | 'underline';
}
export default function TabNav({ navigations, rightElement, className, variant = 'auto' }: typeTabNavProps) {
  if (navigations.length <= 1) return <div className='sm:h-[5rem] max-sm:border-t' />;
  return (
    <div className={cn(
      `max-sm:sticky top-[-2px] pb-px pt-2 max-sm:overflow-x-auto max-sm:overflow-y-hidden max-w-screen whitespace-nowrap text-center`,
      {
        'max-sm:border-b sm:pt-[3rem] sm:w-[20rem]': variant === 'auto',
        'border-b': variant === 'underline'
      },
      className
    )}>
      <div className="flex items-center">
        <div className={cn(
          'flex items-center',
          {
            '-mb-px': variant == 'underline',
            'sm:rounded-lg sm:p-[.2rem] sm:bg-gray-200': variant === 'auto',
            'rounded-lg p-[.2rem] bg-gray-200': variant === 'pill'
          }
        )}>
          {navigations.map(({ label, isActive, href, onClick, className: cnNav, replace }, indexNav) => {
            const Tag = href ? Link : 'div';
            return (
              <Tag
                key={indexNav}
                href={(href ? (isActive ? '' : href) : undefined) as any}
                replace={href? replace : undefined}
                className={cn(
                  'cursor-pointer py-3 px-4 min-w-[5rem] capitalize hover:text-primary text-sm',
                  {
                    'text-primary font-bold': isActive,
                    'sm:rounded-md bg-white': isActive && variant === 'auto',
                    'max-sm:border-b-2 border-primary': isActive && variant === 'auto',
                    'rounded-md bg-white': isActive && variant === 'pill',
                    'border-b-2 border-primary': isActive && variant === 'underline'
                  },
                  cnNav,
                )}
                onClick={onClick}
              >{label}</Tag>
            )
          })}
        </div>
        {(rightElement != undefined) && (<div className='ml-auto pr-6'>{rightElement}</div>)}
      </div>
    </div>
  )
}
