'use client'

import { usePathname, useSearchParams } from 'next/navigation';
import { CaretDownIcon } from '@phosphor-icons/react/dist/ssr';
import { ReactNode, useRef, useEffect, Suspense } from 'react';
import { cn } from '@/externals/utils/fe';
import Link from "next/link";

interface typeProps {
  forcedShow?: boolean;
  menus: typeMenus;
  className?: string;
  rightElement?: ReactNode;
  leftElement?: ReactNode;
  id: string;
  hideSubMenu?: boolean;
}

export default function NavBar(props: typeProps) {
  return (<Suspense fallback={null}><Child {...props} /></Suspense>);
}

function Child({
  forcedShow,
  menus,
  className,
  leftElement,
  rightElement,
  id,
  hideSubMenu
}: typeProps) {
  const pathName = usePathname();
  const searchParams = useSearchParams();
  const pathNames = pathName.split('/');
  const refHrefMenuActive = useRef('');



  /**
   * Use Effect
   */
  useEffect(() => {
    if (refHrefMenuActive.current) {
      const queryString = searchParams.toString();
      const newHref = queryString ? `${pathName}?${queryString}` : pathName;
      if (!(document as any).__navBar) (document as any).__navBar = {};
      (document as any).__navBar[id] = {
        ...((document as any).__navBar[id] ?? {}),
        [refHrefMenuActive.current]: newHref
      }
    }
  }, [pathName, searchParams])



  /**
   * Render JSX
   */
  return (
    <>
      {Boolean(forcedShow) && <div className='sm:h-[3.75rem]' />}
      <div className={cn(
        `fixed z-5 bottom-0 sm:bottom-auto sm:top-0 inset-x-0 border-t sm:border-t-0 sm:border-b backdrop-blur-xs bg-white/90 font-roboto`,
        { 'sm:sticky': !forcedShow }, className
      )}>
        <div className={'block sm:grid grid-cols-[1fr_auto_1fr] max-w-9xl mx-auto sm:px-6'}>
          {leftElement ?? <div />}
          <div className={`sm:pt-2 grid grid-flow-col auto-cols-fr sm:flex sm:gap-6 xl:gap-8 items-center justify-evenly sm:justify-start lg:justify-center overflow-auto`}>
            {menus?.map((menu, indexMenu) => {
              // Init var
              let isActive = false;
              let activedBy: number | 'parent' = -1;
              let primarySubMenus: undefined | typeSubMenu[] = [];
              let primarySubMenu: typeSubMenu | undefined = undefined as any;

              // Check active menu
              const primaryMenu = menu?.find((m) => {
                primarySubMenus = m.subMenus?.map((sm, indexSm) => (
                  sm?.find((s) => {
                    const act = s?.checkIsActive?.(pathNames);
                    if (act) {
                      activedBy = indexSm;
                      isActive = true;
                      primarySubMenu = s;
                    }
                    return act;
                  }) || sm?.[0]
                ));
                if (isActive) return true;

                isActive = Boolean(m?.checkIsActive?.(pathNames));
                if (isActive) {
                  activedBy = 'parent';
                  primarySubMenu = m?.subMenus?.[0]?.[0];
                }
                return isActive;
              }) ?? menu?.[0];

              if (!primaryMenu || !(primaryMenu?.href || primarySubMenu?.href)) return null;
              if (isActive) refHrefMenuActive.current = ((activedBy as any) === 'parent' ? (primaryMenu.href ?? primarySubMenu?.href) : primarySubMenu?.href) ?? '';

              const mainHref = primaryMenu.href ?? primarySubMenu?.href;
              let href = typeof document !== 'undefined' ? (document as any)?.__navBar?.[id]?.[mainHref ?? ''] : undefined;
              href = (isActive && (activedBy as any) === 'parent' ? mainHref : (href ?? mainHref)) ?? '';
              return (
                <div
                  key={indexMenu}
                  className={`[&:hover_.menu-dropdown]:block`}
                >
                  <Link
                    href={href}
                    className={cn(
                      `flex gap-1 sm:gap-1.5 flex-col sm:flex-row items-center justify-center`,
                      `tracking-wide h-[3.75rem] border-transparent`,
                      'border-y-[3px] cursor-pointer',
                      isActive ? 'font-semibold sm:border-b-secondary border-t-secondary sm:border-t-transparent' : 'hover:text-primary'
                    )}
                  >
                    {isActive ? (primaryMenu?.iconAtActive ?? primaryMenu?.icon) : primaryMenu?.icon}
                    <div className='text-sm font-roboto flex items-center justify-center gap-1 truncate overflow-visible'>
                      <div className={'sm:text-sm text-2xs x-nav-label'}>{primaryMenu.label ?? primarySubMenu?.label}</div>
                      {Boolean(primarySubMenus?.length) && !hideSubMenu && (<CaretDownIcon className='text-sm max-sm:hidden -mr-1.5' weight={isActive ? 'bold' : 'regular'} />)}
                    </div>
                  </Link>
                  {Boolean(primarySubMenus?.length) && !hideSubMenu && (
                    <div className='absolute pt-2 hidden menu-dropdown'>
                      <div className='rounded-lg bg-white border p-1 min-w-[14rem]'>
                        {primarySubMenus?.map((primarySubMenu, indexPrimarySubMenu) => {
                          const isSubActive = activedBy === indexPrimarySubMenu;
                          const subHref = primarySubMenu?.href ?? '#';
                          const savedSubHref = typeof document !== 'undefined' ? (document as any)?.__navBar?.[id]?.[subHref] : undefined;
                          const finalSubHref = isSubActive ? subHref : (savedSubHref ?? subHref);
                          return (
                            <Link
                              key={indexPrimarySubMenu}
                              href={finalSubHref}
                              className={cn(
                                `block py-1 px-2 rounded-md hover:bg-slate-100 `,
                                { 'text-primary font-semibold': primarySubMenu?.checkIsActive?.(pathNames) }
                              )}
                            >{primarySubMenu?.label}</Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {rightElement ?? (<div />)}
        </div>
      </div>
    </>
  )
}
