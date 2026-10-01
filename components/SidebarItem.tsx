import Link from 'next/link';
import { cn } from '@/externals/utils/fe';

interface SidebarItemProps {
  href?: string;
  onClick?: () => any;
  isActive?: boolean;
  icon?: any;
  label?: string;
  className?: string;
}

export default function SidebarItem({ href, isActive, icon, label, onClick, className }: SidebarItemProps) {
  const Tag: any = href ? Link : 'div';
  return (
    <Tag
      href={href}
      className={cn(
        'sidebar-link cursor-pointer capitalize text-xs h-[2rem] mt-1',
        'flex items-center rounded-md duration-200',
        { 'bg-black/10 sidebar-link-active': isActive },
        className
      )}
      onClick={onClick}
    >
      {!!icon && (
        <div className="w-(--h) flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="capitalize duration-300 transition-[width]">
        {label ?? ''}
      </div>
    </Tag>
  );
}
