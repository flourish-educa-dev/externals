'use client'

import { DetailedHTMLProps, HTMLAttributes, useRef, useState } from 'react'
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { cn } from '../utils/fe';

export default function Carousel({
  items,
  indicatorPosition,
  className,
  ...props
}: DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement> & {
  items: Array<DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement> & { bgImage: string }>;
  indicatorPosition?: 'inside' | 'outside';
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function handleScroll() {
    if (scrollRef.current) {
      const index = Math.round(scrollRef.current.scrollLeft / scrollRef.current.clientWidth);
      setActiveIndex(index);
    }
  };

  function scrollLeft() {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: -scrollRef.current.clientWidth, behavior: 'smooth' });
  };

  function scrollRight() {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: scrollRef.current.clientWidth, behavior: 'smooth' });
  };

  return (
    <>
      <div
        {...props}
        className={cn('relative aspect-2/1 overflow-hidden rounded-lg group', className)}
      >
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className='overflow-auto flex h-full snap-x snap-mandatory'
          style={{ scrollbarWidth: "none", scrollSnapType: "x mandatory" }}
        >
          {items?.map(({ children, style, bgImage, className: itemClassName, ...item }, index) => (
            <div
              key={index}
              {...item}
              className={cn('flex-none w-full h-full bg-cover bg-center snap-start', itemClassName)}
              style={{
                backgroundImage: bgImage ? `URL('${bgImage}')` : undefined,
                ...style
              }}
            >
              {children}
            </div>
          ))}
        </div>

        <button
          onClick={scrollLeft}
          className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-white/30 hover:bg-white/70 backdrop-blur-sm text-black p-1.5 md:p-2 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all cursor-pointer"
          aria-label="Previous slide"
        >
          <CaretLeftIcon className="w-4 h-4 md:w-6 md:h-6" weight="bold" />
        </button>
        <button
          onClick={scrollRight}
          className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-white/30 hover:bg-white/70 backdrop-blur-sm text-black p-1.5 md:p-2 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all cursor-pointer"
          aria-label="Next slide"
        >
          <CaretRightIcon className="w-4 h-4 md:w-6 md:h-6" weight="bold" />
        </button>
      </div>

      <div className={`justify-center flex gap-1.5 mt-2 ${indicatorPosition == 'inside' ? 'bottom-2' : '-bottom-2'}`}>
        {items?.map((_, index) => (
          <div
            key={index}
            className={cn(
              "h-1 rounded-full transition-all duration-300",
              index === activeIndex ? "w-4 bg-gray-400" : "w-1 bg-gray-400/50"
            )}
          />
        ))}
      </div>
    </>
  )
}
