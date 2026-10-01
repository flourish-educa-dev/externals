'use client'

import Search from "@/externals/components/Search"
import { api, cn } from "@/externals/utils/fe"
import { ArrowDownIcon, ArrowUpIcon, ClipboardIcon, CopyIcon, DotsSixVerticalIcon } from "@phosphor-icons/react"
import { Dispatch, SetStateAction, useEffect, useState, useRef, RefObject, JSX } from "react"
import { toast } from "react-toastify"


export default function DnDSelect({
  stateAssigned,
  stateUnassigned,
  stateFilter,
  optionFromApi,
  renderAssigned,
  renderUnassigned,
  clipboardKey,
  topElementAssigned,
  topElementUnassigned,
}: {
  renderAssigned: (items: any[], filter: any) => React.ReactNode[];
  renderUnassigned: (items: any[], filter: any) => React.ReactNode[];
  stateAssigned?: [any[], Dispatch<SetStateAction<any[]>>];
  stateUnassigned?: [any[], Dispatch<SetStateAction<any[]>>];
  stateFilter?: [{ assigned: any; unassigned: any }, Dispatch<SetStateAction<{ assigned: any; unassigned: any }>>];
  optionFromApi?: {
    primaryKey?: string;
    url: string;
    objParams?: Record<string, any>;
    prerender: (data: Record<string, any>[]) => any[];
  };
  clipboardKey?: string;
  topElementAssigned?: React.ReactNode;
  topElementUnassigned?: React.ReactNode;
}) {

  const [assignedItems, setAssignedItems] = stateAssigned ?? useState<any[]>([]);
  const [unassignedItems, setUnassignedItems] = stateUnassigned ?? useState<any[]>([]);
  const [filterObj, setFilterObj] = stateFilter ?? useState<{ assigned: any, unassigned: any }>({
    assigned: { search: "", class_name: "" },
    unassigned: { search: "", class_id: "", per_page: 50, page: 1, last_page: 1 }
  });

  const [loading, setLoading] = useState(true);
  const refAccessCoPas = useRef(false);
  const [copyValues, setCopyValues] = useState<any[] | undefined>(undefined);

  const assignedDropRef = useRef<HTMLDivElement>(null);
  const unassignedDropRef = useRef<HTMLDivElement>(null);

  const targetClasses = ['bg-blue-50', 'border-blue-400', '[&>*]:pointer-events-none'];
  const hoverClasses = ['bg-blue-100', 'border-blue-500', '!border-solid', 'ring-4', 'ring-blue-400/40'];

  const onDragEndItem = () => {
    assignedDropRef.current?.classList.add('bg-gray-50');
    assignedDropRef.current?.classList.remove(...targetClasses, ...hoverClasses);
    unassignedDropRef.current?.classList.add('bg-gray-50');
    unassignedDropRef.current?.classList.remove(...targetClasses, ...hoverClasses);
  };

  const onDragField = (e: React.DragEvent<HTMLDivElement>, targetRef: RefObject<HTMLDivElement | null>, action: 'enter' | 'leave') => {
    e.preventDefault();
    if (action == 'enter') { if (targetRef.current?.classList.contains('bg-blue-50')) targetRef.current.classList.add(...hoverClasses); }
    else if (targetRef.current?.classList.contains('bg-blue-100')) targetRef.current.classList.remove(...hoverClasses);
  };

  useEffect(() => {
    (async () => {
      if (clipboardKey) {
        try {
          const parsed = JSON.parse(await navigator.clipboard?.readText() || '{}');
          if (parsed?.type == clipboardKey && parsed.data?.length) setCopyValues(parsed.data);
        } catch (err) { }
      }

      try {
        const accessCopy = (await navigator.permissions.query({ name: "clipboard-write" as PermissionName }))?.state;
        const accessPaste = (await navigator.permissions.query({ name: "clipboard-read" as PermissionName }))?.state;
        refAccessCoPas.current = accessCopy == "granted" && accessPaste == "granted";
      } catch (err) { }
    })();
  }, [clipboardKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const omitIds = assignedItems?.map((s: any) => s.id) || [];

    let customFilters: any[] = [];
    try { customFilters = JSON.parse(optionFromApi?.objParams?.filters || '[]') } catch (e) { }

    if (optionFromApi) {
      const primaryKey = optionFromApi.primaryKey ?? 'id';
      api({
        url: optionFromApi.url,
        objParams: {
          ...optionFromApi.objParams,
          ...filterObj.unassigned,
          filters: JSON.stringify([
            ...customFilters,
            ...(omitIds.length ? [[primaryKey, 'not in', omitIds]] : [])
          ])
        }
      }).then(async (res) => {
        if (active && res.status === 200) {
          const { data, paginate } = await res.json();
          setUnassignedItems(optionFromApi.prerender(data || []));
          if (paginate) {
            setFilterObj((prev) => ({
              ...prev,
              unassigned: {
                ...prev.unassigned,
                last_page: paginate.last_page,
                page: paginate.page
              }
            }));
          }
        }
      }).finally(() => active && setLoading(false));
    } else {
      if (active) setLoading(false);
    }
    return () => { active = false };
  }, [JSON.stringify(filterObj.unassigned), optionFromApi?.objParams?.filters]);

  const unassignedItemsFiltered = unassignedItems?.filter((s: any) => !(assignedItems || []).find((a: any) => a.id === s.id)) || [];

  let finalAssigned = assignedItems || [];
  let finalUnassigned = unassignedItemsFiltered;

  const renderedAssignedNodes = renderAssigned(finalAssigned, filterObj.assigned) || [];
  const renderedUnassignedNodes = renderUnassigned(finalUnassigned, filterObj.unassigned) || [];

  return (
    <div className='grid lg:grid-cols-[1fr_auto_1fr] grid-cols-1 gap-4'>
      {/* Box Assigned */}
      <div className="card shadow-none! p-4 relative">
        <div className="w-full min-h-6">
          <div className="absolute right-4 top-4 flex items-center gap-2">
            {(refAccessCoPas.current && !!copyValues && clipboardKey) && (
              <div
                className="badge flex items-center gap-1 bg-green-100/70 hover:bg-green-100 text-green-600 rounded-md cursor-pointer"
                onClick={(e) => {
                  setAssignedItems((prev) => ([...copyValues?.filter((s: any) => !prev.find((p: any) => p.id === s.id)), ...prev]));
                  const originalContent = (e.target as any)?.innerHTML;
                  (e.target as any).innerHTML = 'Pasted!'
                  setTimeout(() => (e.target as any).innerHTML = originalContent, 1000);
                }}
              >
                <ClipboardIcon weight='bold' className="text-sm mb-1px" />
                <span>Paste</span>
              </div>
            )}
            {(clipboardKey) && (
              <div
                className={cn(
                  "badge flex items-center gap-1 rounded-md cursor-pointer bg-slate-100 text-slate-400",
                  { "bg-sky-100/70 hover:bg-sky-100 text-sky-500": refAccessCoPas.current && assignedItems?.length }
                )}
                onClick={async (e) => {
                  if (!assignedItems?.length) return null;
                  try {
                    if (refAccessCoPas.current) {
                      await navigator.clipboard.writeText(JSON.stringify({ type: clipboardKey, data: assignedItems }));
                      setCopyValues(assignedItems);
                      const originalContent = (e.target as any)?.innerHTML;
                      (e.target as any).innerHTML = 'Copied!'
                      setTimeout(() => (e.target as any).innerHTML = originalContent, 3000);
                    } else toast.error("Aktifkan akses clipboard pada browser!");
                  } catch (e) { }
                }}
              >
                <CopyIcon weight='bold' className="text-sm mb-1px" />
                <span>Copy</span>
              </div>
            )}
          </div>
          {topElementAssigned}
        </div>

        <div className="flex items-end mt-6">
          <div className="flex gap-2 font-semibold h-min">
            <div
              onClick={() => {
                const disabledIds = renderedAssignedNodes.filter((r: any) => r?.props["data-disabled"]).map((r: any) => r?.props["data-id"]);
                setAssignedItems(prev => prev.map((s: any) => finalAssigned.find((f: any) => f.id === s.id) && !disabledIds.includes(s.id) ? { ...s, _isSelected: true } : s));
              }}
              className="text-xs py-1 px-1.5 rounded-md bg-slate-100 cursor-pointer"
            >Select All</div>
            <div
              onClick={() => setAssignedItems(prev => prev.map((s: any) => ({ ...s, _isSelected: false })))}
              className="text-xs py-1 px-1.5 rounded-md bg-slate-100 cursor-pointer"
            >Clear Select</div>
          </div>
          <div className="ml-auto">
            <Search
              onSubmit={(val) => setFilterObj(prev => ({ ...prev, assigned: { ...prev.assigned, search: val } }))}
              className="h-8 rounded-full max-w-[12rem] shadow-none"
            />
          </div>
        </div>

        <div
          ref={assignedDropRef}
          className="rounded-lg p-2 border-2 border-dashed mt-4 bg-gray-50 h-[25rem] overflow-y-auto transition-all duration-200"
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => onDragField(e, assignedDropRef, 'enter')}
          onDragLeave={(e) => onDragField(e, assignedDropRef, 'leave')}
          onDrop={(e) => {
            e.preventDefault();
            onDragEndItem();
            try {
              const data = JSON.parse(e.dataTransfer.getData('text/plain'));
              if (data.source !== 'unassigned') return;
              const itemToDrop = unassignedItems.find((s: any) => s.id === data.id);
              if (itemToDrop && !assignedItems.find((a: any) => a.id === data.id)) {
                setAssignedItems(prev => [...(prev || []), { ...itemToDrop, _isSelected: false }]);
                setUnassignedItems(prev => prev.map((s: any) => s.id === data.id ? { ...s, _isSelected: false } : s));
              }
            } catch (err) { }
          }}
        >
          {/* !!! HERE: dont use finalAssigned for looping cause it will different length with renderedAssignedNodes */}
          {renderedAssignedNodes.length ? renderedAssignedNodes.map((RenderedNode: any) => {
            const isDisabled = RenderedNode?.props["data-disabled"];
            return (
              <div
                key={RenderedNode?.props["data-id"]}
                draggable={!isDisabled}
                onDragStart={(e) => {
                  if (isDisabled) {
                    e.preventDefault();
                    return;
                  }
                  e.dataTransfer.setData('text/plain', JSON.stringify({ id: RenderedNode?.props["data-id"], source: 'assigned' }));
                  unassignedDropRef.current?.classList.remove('bg-gray-50');
                  unassignedDropRef.current?.classList.add(...targetClasses);
                }}
                onDragEnd={onDragEndItem}
                onClick={() => {
                  if (isDisabled) return;
                  setAssignedItems(prev => prev.map((x: any) => x.id === RenderedNode?.props["data-id"] ? { ...x, _isSelected: !x._isSelected } : x))
                }}
              >
                <div className={cn('bg-white border rounded-lg my-2 px-3 py-2 flex items-center gap-2 transition-colors select-none', { 'border-green-400': RenderedNode?.props["data-selected"] && !isDisabled, 'bg-gray-50 cursor-not-allowed': isDisabled, 'cursor-pointer': !isDisabled })}>
                  <div className={cn('border-2 rounded-full aspect-square w-4 flex items-center justify-center transition-all', { 'border-4 border-green-400': RenderedNode?.props["data-selected"] && !isDisabled, 'border-gray-200': isDisabled })} />

                  {/* Dynamic Rendered Component Wrapper */}
                  <div className={cn("grow min-w-0", { "opacity-60": isDisabled })}>
                    {RenderedNode}
                  </div>

                  <div className={cn("ml-auto py-1", { "cursor-grab": !isDisabled, "text-gray-300": isDisabled })}>
                    <DotsSixVerticalIcon weight='bold' />
                  </div>
                </div>
              </div>
            )
          }) : <div className="text-center text-sm text-gray-400 mt-4">Kosong</div>}
        </div>
      </div>

      {/* Box Control Assign/Unassign */}
      <div className="flex flex-row-reverse lg:flex-col justify-center gap-2">
        <div
          onClick={() => {
            const toAdd = finalUnassigned.filter((s: any) => s._isSelected);
            if (toAdd.length) {
              setAssignedItems(prev => [...(prev || []), ...toAdd.map((s: any) => ({ ...s, _isSelected: false }))]);
              setUnassignedItems(prev => prev.map((s: any) => ({ ...s, _isSelected: false })));
            }
          }}
          className={cn("btn transition-opacity max-lg:grow", { "opacity-50 cursor-not-allowed": !finalUnassigned.find((s: any) => s._isSelected) })}
        >
          <ArrowUpIcon weight="bold" className="lg:-rotate-90" />
          <span>Assign ({finalUnassigned.filter((s: any) => s._isSelected).length})</span>
        </div>
        <div
          onClick={() => {
            const toRemove = (finalAssigned || []).filter((s: any) => s._isSelected).map((s: any) => s.id);
            if (toRemove.length) {
              setAssignedItems(prev => (prev || []).filter((s: any) => !toRemove.includes(s.id)));
            }
          }}
          className={cn("btn bg-danger transition-opacity max-lg:grow", { "opacity-50 cursor-not-allowed": !(finalAssigned || []).find((s: any) => s._isSelected) })}
        >
          <ArrowDownIcon weight="bold" className="lg:-rotate-90" />
          <span>Unassign ({(finalAssigned || []).filter((s: any) => s._isSelected).length})</span>
        </div>
      </div>

      {/* Box Unassigned */}
      <div className="card shadow-none! p-4">
        {topElementUnassigned}
        <div className="flex items-end mt-6">
          <div className="flex gap-2 font-semibold h-min">
            <div
              onClick={() => {
                const disabledIds = renderedUnassignedNodes.filter((r: any) => r?.props?.["data-disabled"]).map((r: any) => r?.props?.["data-id"]);
                setUnassignedItems(prev => prev.map((s: any) => {
                  const idx = finalUnassigned.findIndex(f => f.id === s.id);
                  const node = idx !== -1 ? renderedUnassignedNodes[idx] : null;
                  const isHidden = (node as JSX.Element)?.props?.["data-hidden"];
                  if (isHidden) return s;
                  return finalUnassigned.find((f: any) => f.id === s.id) && !disabledIds.includes(s.id) ? { ...s, _isSelected: true } : s;
                }));
              }}
              className="text-xs py-1 px-1.5 rounded-md bg-slate-100 cursor-pointer"
            >Select All</div>
            <div
              onClick={() => setUnassignedItems(prev => prev.map((s: any) => ({ ...s, _isSelected: false })))}
              className="text-xs py-1 px-1.5 rounded-md bg-slate-100 cursor-pointer"
            >Clear Select</div>
          </div>
          <div className="ml-auto">
            <Search
              onSubmit={(val) => setFilterObj(prev => ({ ...prev, unassigned: { ...prev.unassigned, search: val } }))}
              className="h-8 rounded-full max-w-[12rem] shadow-none"
            />
          </div>
        </div>

        <div
          ref={unassignedDropRef}
          className="rounded-lg p-2 border-2 border-dashed mt-4 bg-gray-50 h-[25rem] overflow-y-auto transition-all duration-200"
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => onDragField(e, unassignedDropRef, 'enter')}
          onDragLeave={(e) => onDragField(e, unassignedDropRef, 'leave')}
          onDrop={(e) => {
            e.preventDefault();
            onDragEndItem();
            try {
              const data = JSON.parse(e.dataTransfer.getData('text/plain'));
              if (data.source === 'assigned') setAssignedItems(prev => (prev || []).filter((a: any) => a.id !== data.id));
            } catch (err) { }
          }}
        >
          {loading ? <div className="text-center text-sm text-gray-400 mt-4">Loading...</div> :
            finalUnassigned.length ? (<>
              {finalUnassigned.map((res: any, idx: number) => {
                const RenderedNode = renderedUnassignedNodes[idx];
                const isHidden = (RenderedNode as JSX.Element)?.props?.["data-hidden"];
                if (!RenderedNode || isHidden) return null;
                const isDisabled = (RenderedNode as JSX.Element)?.props?.["data-disabled"];
                return (
                  <div
                    key={res.id}
                    draggable={!isDisabled}
                    onDragStart={(e) => {
                      if (isDisabled) return e.preventDefault();
                      e.dataTransfer.setData('text/plain', JSON.stringify({ id: res.id, source: 'unassigned' }));
                      assignedDropRef.current?.classList.remove('bg-gray-50');
                      assignedDropRef.current?.classList.add(...targetClasses);
                    }}
                    onDragEnd={onDragEndItem}
                    onClick={() => {
                      if (!isDisabled) setUnassignedItems(prev => prev.map((x: any) => x.id === res.id ? { ...x, _isSelected: !x._isSelected } : x))
                    }}
                  >
                    <div className={cn('bg-white border rounded-lg my-2 px-3 py-2 flex items-center gap-2 transition-colors select-none', { 'border-green-400': res._isSelected && !isDisabled, 'bg-gray-50 cursor-not-allowed': isDisabled, 'cursor-pointer': !isDisabled })}>
                      <div className={cn('border-2 rounded-full aspect-square w-4 flex items-center justify-center transition-all', { 'border-4 border-green-400': res._isSelected && !isDisabled, 'border-gray-200': isDisabled })} />

                      <div className={cn("grow min-w-0", { "opacity-60": isDisabled })}>
                        {RenderedNode}
                      </div>

                      <div className={cn("ml-auto py-1", { "cursor-grab": !isDisabled, "text-gray-300": isDisabled })}>
                        <DotsSixVerticalIcon weight='bold' />
                      </div>
                    </div>
                  </div>
                )
              })}
              {((filterObj?.unassigned?.page || 1) < (filterObj?.unassigned?.last_page || 1)) && (
                <div className="flex py-4">
                  <div
                    onClick={() => setFilterObj(prev => ({ ...prev, unassigned: { ...prev.unassigned, page: (prev.unassigned.page || 1) + 1 } }))}
                    className="text-sm text-sky-500 hover:text-sky-600 mx-auto cursor-pointer"
                  >Tampilkan Lebih Banyak</div>
                </div>
              )}
            </>) : <div className="text-center text-sm text-gray-400 mt-4">Kosong</div>}
        </div>

        <div className="flex items-center mt-2 justify-end text-sm">
          <div>Limitasi item: </div>
          <select
            className="font-medium cursor-pointer hover:bg-gray-100 rounded-md pl-2 py-1"
            value={filterObj?.unassigned?.per_page || 50}
            onChange={(e) => setFilterObj(prev => ({ ...prev, unassigned: { ...prev.unassigned, per_page: e.target.value } }))}
          >
            {[50, 100, 500, 1000, 'all'].map((val) => (
              <option key={val} value={val}>{val === 'all' ? 'Semua' : `${val} Data`}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
