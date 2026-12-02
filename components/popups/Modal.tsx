'use client'

import { cn } from '../../utils/fe';
import { XIcon } from "@phosphor-icons/react";
import { ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export interface typeModalProps {
  children?: ReactNode;
  show?: boolean;
  toHide?: (isShow?: any) => any;
  justHidden?: boolean;
  className?: string;
  title?: ReactNode;
  noHeader?: boolean;
  noBtnClose?: boolean;
  ignoreClickOutside?: boolean;
  forceModal?: boolean;
  rightElement?: ReactNode;
  variant?: 'glass' | 'plain'
}

export default function Modal({
  children,
  show,
  toHide,
  justHidden,
  className,
  title,
  noHeader,
  noBtnClose,
  ignoreClickOutside,
  forceModal,
  rightElement,
  variant
}: typeModalProps) {
  const refStage1 = useRef<HTMLDivElement>(null);
  const refStage2 = useRef<HTMLDivElement>(null);

  /**
   * Function handler
   */
  function onHide() {
    if (refStage1.current) {
      refStage1.current.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        toHide?.(false);
      }, 300); // Smooth transition scroll
    } else {
      toHide?.(false);
    }
  }



  /**
   * Use effect
   */
  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        if (refStage2.current) {
          refStage2.current.scrollIntoView({ behavior: "smooth", block: "start" });
          refStage2.current.onclick = onHide;
          if (refStage1.current) refStage1.current.onclick = onHide;
        }
      }, 300); // Smooth transition scroll
    } else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [show]);



  /**
   * Render JSX
   */
  if (!(show || justHidden)) return null;
  if (typeof window === 'undefined') return null;
  return createPortal(
    <div
      className={cn('fixed inset-0 z-20 bg-black/50 overflow-auto sm:px-2 max-sm:[scrollbar-width:none]', show ? 'sm:flex' : 'hidden!')}
      style={{ scrollSnapType: "both mandatory" }}
      onClick={(e) => { if (!ignoreClickOutside && e.target == e.currentTarget) onHide(); }}
      onScroll={(event) => { if (window.innerWidth < 640 && (event.target as HTMLDivElement).scrollTop == 0) onHide(); }}
    >
      {!forceModal && (<>
        <div ref={refStage1} className="h-[50vh] snap-start sm:hidden" />
        <div ref={refStage2} className="h-[calc(50vh-4rem)] snap-start sm:hidden" />
      </>)}
      <div
        className={cn(
          "sm:rounded-xl bg-white max-w-2xl w-full mx-auto mt-[2rem] sm:mb-[2rem] py-1.5 transition-transform duration-200 ease-out h-max",
          "scroll-mt-[2rem] max-sm:snap-start",
          forceModal ? "rounded-2xl" : "max-sm:rounded-t-2xl",
          { "bg-gray-100/80 backdrop-blur-xs": variant != 'plain' },
          className
        )}
      >
        <div>
          {!forceModal && (<div className="sm:hidden w-[3rem] h-1 mx-auto bg-gray-400 rounded-full mb-1" />)}
          {!noHeader && (
            <div className="flex items-center px-4 pb-2 sm:pt-2 font-bold text-lg sm:text-xl capitalize x-modal-header">
              {!noBtnClose && (
                <div
                  className="h-[1.75rem] aspect-square rounded-full flex cursor-pointer bg-primary/10 hover:bg-primary/20 mr-2 shrink-0"
                  onClick={onHide}
                ><XIcon weight="bold" className="text-base sm:text-lg m-auto" /></div>
              )}
              {title}
              {rightElement}
            </div>
          )}
        </div>
        <div className={cn(
          "x-content max-sm:overflow-auto",
          { "bg-white m-4 rounded-lg": variant != 'plain' },
          { "max-sm:h-[calc(100vh-7rem)]": !forceModal }
        )}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
