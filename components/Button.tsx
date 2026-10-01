'use client'

import Link from "next/link";
import { ButtonHTMLAttributes, DetailedHTMLProps } from "react";
import { UrlObject } from "url";
import { cn } from "../utils/fe";


export type typeButtonProps = {
  isLoading?: boolean;
  isResponsive?: boolean;
  href?: string | UrlObject;
  variant?: 'btn' | 'btn-flat' | 'btn-outline';
} & DetailedHTMLProps<
  ButtonHTMLAttributes<HTMLButtonElement>,
  HTMLButtonElement
>

// function WrapperButton({ children, href, ...params }: typeButtonProps) {
//   if (href) {
//     return (<Link href={href ?? ''} {...params as any}>{children}</Link>)
//   } else {
//     return (<button {...params}>{children}</button>)
//   }
// }

export default function Button({
  className,
  children,
  isLoading,
  disabled,
  isResponsive,
  variant = 'btn',
  href,
  ...props
}: (typeButtonProps)) {
  // return (
  //   <WrapperButton
  //     className={cn(variant, { 'btn-loading': isLoading }, className)}
  //     {...props}
  //     disabled={isLoading || disabled}
  //   >{children}</WrapperButton>
  // )
  const Tag: any = href ? Link : 'button';
  return (
    <Tag
      className={cn(variant, { 'btn-loading': isLoading }, className)}
      {...props}
      disabled={isLoading || disabled}
      href={href}
    >{children}</Tag>
  )
}