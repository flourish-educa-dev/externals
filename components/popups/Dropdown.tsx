import { cn } from "@/externals/utils/fe";
import { DetailedHTMLProps, Dispatch, HTMLAttributes, SetStateAction, useEffect, useRef } from "react";

type typeDropdownProps = DetailedHTMLProps<
  HTMLAttributes<HTMLDivElement>,
  HTMLDivElement
> & {
  justHidden?: boolean;
  show: boolean;
  toHide: Dispatch<SetStateAction<any | ((prev: any) => void)>>;
  isMobileFirst?: boolean;
}


export default function Dropdown({
  justHidden,
  show,
  toHide,
  children,
  className,
  isMobileFirst,
  ...props
}: typeDropdownProps) {
  const refDropDown = useRef<HTMLDivElement>(null);



  /**
   * Use effect
   */
  useEffect(() => {
    function onClickOutSide(event: MouseEvent) {
      // if (!refDropDown.current?.contains(event.target as Node)) setTimeout(() => toHide(false), 300); // avoiding double call event onclick (especially on component InputDate)
      if (!refDropDown.current?.contains(event.target as Node)) toHide(false);
    }

    // if (show) document.addEventListener("click", onClickOutSide);
    if (show) setTimeout(() => document.addEventListener("click", onClickOutSide), 0); // avoiding double call event onclick (especially on component InputDate)

    return () => document.removeEventListener("click", onClickOutSide);
  }, [show]);



  /**
   * Render JSX
   */
  if (!(show || justHidden)) return null;
  return (<>
    {!!isMobileFirst && (<div className="bg-black/50 fixed inset-0 z-20 sm:hidden max-sm:overflow-hidden" />)}
    <div
      {...props}
      ref={refDropDown}
      className={cn(
        `absolute w-full sm:rounded-xl border shadow bg-white/95 backdrop-blur-xs duration-75 overflow-auto`,
        show ? "opacity-100 z-20" : "opacity-0 z-[-1]",
        {
          [
            "fixed sm:absolute" +
            `max-sm:w-full max-sm:left-0 max-sm:bottom-0 max-sm:rounded-t-2xl` +
            `max-sm:min-h-[20rem] max-sm:max-h-[calc(100vh-8rem)] max-sm:pt-2`
          ]: isMobileFirst
        },
        className
      )}
    >{children}</div>
  </>)
}