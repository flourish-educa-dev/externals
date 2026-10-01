'use client'

import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/externals/utils/fe';
import { createPortal } from 'react-dom';
import { useRef, useEffect } from 'react';
import SidebarItem from './SidebarItem';



export function toggleSidebar(classNameBody = 'sidebar-showed', show?: boolean) {
  const clsBody = document.body.classList;
  if (show == undefined) show = !clsBody.contains(classNameBody);
  if (show) clsBody.add(classNameBody);
  else clsBody.remove(classNameBody);
  localStorage.setItem(classNameBody, String(show));
}


interface typeProps {
  menus: typeMenus;
  id: string;
}
export default function Sidebaritems({ menus, id }: typeProps) {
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
      if (!(document as any).__sidebarItems) (document as any).__sidebarItems = {};
      (document as any).__sidebarItems[id] = {
        ...((document as any).__sidebarItems[id] ?? {}),
        [refHrefMenuActive.current]: newHref
      }
    }
  }, [pathName, searchParams])



  /**
   * Render JSX
   */
  return (<>
    {createPortal(
      <style>{`
        .sidebar-link-active::before {
          content: "";
          position: absolute;
          background: var(--color-secondary);
          height: 1.8rem;
          width: 4px;
          border-radius: 4px;
          margin-left: -4px
        }
      `}</style>,
      document.head
    )}
    {menus?.map((menu, indexMenu) => {
      // Init var
      let isActive = false;
      // let primarySubMenus: undefined | typeSubMenu[] = [];
      let primarySubMenu: typeSubMenu | undefined = undefined as any;

      // Check active menu
      const primaryMenu = menu?.find((m) => {
        // primarySubMenus = m.subMenus?.map((sm) => (
        //   sm?.find((s) => {
        //     const act = s?.checkIsActive?.(pathNames);
        //     if (act) {
        //       isActive = true;
        //       primarySubMenu = s;
        //     }
        //     return act;
        //   }) || sm?.[0]
        // ));
        if (isActive) return true;

        isActive = Boolean(m?.checkIsActive?.(pathNames));
        if (isActive) primarySubMenu = m?.subMenus?.[0]?.[0];
        return isActive;
      }) ?? menu?.[0];

      // Resturn JSX
      if (!primaryMenu) return null;
      if (!(primaryMenu.href || primarySubMenu?.href)) return (
        <div
          key={indexMenu}
          className={cn(`pt-3 text-2xs font-bold px-3`, { 'border-t mt-4': indexMenu })}
        >
          {primaryMenu.label}
        </div>
      );
      if (isActive) refHrefMenuActive.current = primaryMenu?.href ?? '';

      let href = typeof document !== 'undefined' ? (document as any)?.__sidebarItems?.[id]?.[primaryMenu?.href ?? ''] : undefined;
      href = (isActive ? primaryMenu?.href : (href ?? primaryMenu?.href)) ?? '';

      return (
        <SidebarItem
          key={indexMenu}
          href={href}
          isActive={isActive}
          icon={primaryMenu?.icon ?? '-'}
          label={primaryMenu?.label}
        />
      )
    })}
  </>)
}
