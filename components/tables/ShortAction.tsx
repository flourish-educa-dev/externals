'use client'

import { Dispatch, SetStateAction, RefObject, useEffect } from 'react';
import Link from 'next/link';
import { cn } from '../../utils/fe';
import { typeSingleActionTable } from './Table';

export interface typeShortActionState {
  y: number;
  x: number;
  isRight?: boolean;
  isBottom?: boolean;
  show?: boolean;
}

export interface ShortActionProps {
  ref?: RefObject<HTMLDivElement | null>;
  stateShortAction: [typeShortActionState, Dispatch<SetStateAction<typeShortActionState>>];
  actions: typeSingleActionTable[];
  className?: string;
}

export default function ShortAction({
  ref,
  stateShortAction,
  actions,
  className,
}: ShortActionProps) {
  const [State, setState] = stateShortAction;

  useEffect(() => {
    if (!State?.show || !setState) return;
    const onClickOutside = () => {
      setState((prev) => ({ ...prev, show: false, x: 0, y: 0 }));
    };
    const onResize = () => setState((prev) => ({ ...prev, show: false, x: 0, y: 0 }));

    window.addEventListener("resize", onResize);
    const timeoutId = setTimeout(() => document.addEventListener("click", onClickOutside), 0);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("click", onClickOutside);
      window.removeEventListener("resize", onResize);
    };
  }, [State?.show, setState]);

  return (
    <div
      ref={ref}
      style={{ left: State.x, top: State.y }}
      className={cn(
        "capitalize whitespace-nowrap bg-white min-w-[8rem] rounded-xl overflow-hidden absolute border divide-y shadow z-50",
        {
          '-translate-x-full -translate-y-full rounded-br-none': State.isRight && State.isBottom,
          '-translate-x-full rounded-tr-none': State.isRight && !State.isBottom,
          '-translate-y-full rounded-bl-none': !State.isRight && State.isBottom,
          'rounded-tl-none': !State.isRight && !State.isBottom,
        },
        State.show ? 'opacity-100 transition-opacity duration-200' : 'opacity-0 pointer-events-none',
        className
      )}
    >
      {actions?.map((act, indexAct) => {
        if (act.hide) return null;
        const Tag: any = act.href ? Link : 'div';
        return (
          <Tag
            key={indexAct}
            href={act.href as any}
            onClick={act.onClick as any}
            className={cn(
              'flex items-center h-[2rem] text-2xs font-semibold gap-2 px-4',
              'cursor-pointer hover:bg-slate-50',
              { 'text-red-500': act.label == 'hapus' },
              act.className
            )}
          >
            {act.icon}
            <div>{act.label}</div>
          </Tag>
        );
      })}
    </div>
  );
}

export function onClickShortAction(
  ref: RefObject<HTMLDivElement | null>,
  btnElement: any
) {
  const rect = btnElement.getBoundingClientRect();

  let isRight = false;
  let isBottom = false;

  if (ref.current) {
    const saRect = ref.current.getBoundingClientRect();
    const width = saRect.width || 160;
    const height = saRect.height || 100;
    isRight = (rect.left + width) > window.innerWidth;
    isBottom = (rect.top + height) > window.innerHeight;
  }

  return {
    x: rect.left + window.scrollX + (rect.width / 2),
    y: rect.top + window.scrollY + (rect.height / 2),
    isRight,
    isBottom,
    show: true
  };
}
