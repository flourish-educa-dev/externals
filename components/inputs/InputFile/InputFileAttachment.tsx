'use client'

import { ReactNode, useEffect, useId, useRef } from "react"
import client, { useFormManager } from '@/externals/utils/client';
import { cn } from '@/externals/utils/fe';
import { FileArrowUpIcon, FilePlusIcon } from "@phosphor-icons/react"
import { typeInputProps } from "../_types/input";
import FileAttachmentList from "./_components/FileAttachmentList";

export type InputFileAttachmentProps = Omit<typeInputProps, "defaultValue" | "placeholder"> & {
  noUnset?: boolean;
  isBulk?: boolean;
  childrenOnEmpty?: ReactNode;
}

export default function InputFileAttachment({
  fm,
  noLabel,
  isCleanUp,
  noUnset,
  validation,
  childrenOnEmpty,

  disabled,
  readOnly,
  className,
  onChange,
  required,
  isBulk,
  accept,
  label,
  value,
  name,
  id,

  ...props
}: InputFileAttachmentProps) {
  const refInput = useRef<HTMLInputElement>(null);
  const refDropZone = useRef<HTMLDivElement>(null);
  const refBulkDropZone = useRef<HTMLDivElement>(null);

  if (!fm) fm = useFormManager();
  if (!name) name = useId();



  /**
   * Use effect
   */
  useEffect(() => {
    const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    return () => { delete fm.validations.current[prevName] }
  }, [validation, name]);

  useEffect(() => {
    if (isBulk) return;
    if (refInput.current && refInput.current?.files?.[0] != value) {
      if (value instanceof File) {
        const dataTransfer = new DataTransfer()
        dataTransfer.items.add(value)
        refInput.current.files = dataTransfer.files
      } else (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set)?.call?.(refInput.current, null);
      refInput.current.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, [value, isBulk]);

  useEffect(() => {
    if (isBulk) return;
    if (fm.getValue(name) instanceof File && refInput.current) {
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(fm.getValue(name))
      refInput.current.files = dataTransfer.files
    }
  }, [fm.getValue(name), isBulk]);

  useEffect(() => () => {
    if (isCleanUp) {
      fm.removeValue(name);
      delete fm.validations.current[name];
    }
  }, []);



  /**
   * Handlers
   */
  const handleAddFiles = (newFiles: File[]) => {
    if (!newFiles || newFiles.length === 0) return;
    if (!isBulk) {
      const blobFile = newFiles[0];
      const invalids: string[] = [];
      if (!blobFile && required) invalids.push("Field tidak boleh kosong!");
      if (accept && blobFile) {
        const rule = accept.replaceAll(" ", "").replaceAll(",", "|").replaceAll("/*", "[/*]")
        const extName = blobFile.name.split(".").pop() ?? ""
        if (!(new RegExp(rule).test(blobFile.type) || new RegExp(rule).test(`.${extName}`))) {
          invalids.push(`File harus bertipe ${accept}`)
        }
      }
      fm.setValue(name, blobFile);
      if (JSON.stringify(invalids) != JSON.stringify(fm.invalids[name])) fm.setInvalids((prev: any) => ({ ...prev, [name]: invalids }));
    } else {
      const currentVal = fm.getValue(name);
      const currentList = Array.isArray(currentVal) ? currentVal : (currentVal ? [currentVal] : []);
      const updated = [...currentList, ...newFiles];
      fm.setValue(name, updated);

      if (accept) {
        const rule = accept.replaceAll(" ", "").replaceAll(",", "|").replaceAll("/*", "[/*]");
        const regex = new RegExp(rule);
        newFiles.forEach((file, idx) => {
          const itemKey = `${name}[${currentList.length + idx + 1}]`;
          const extName = file.name.split(".").pop() ?? "";
          if (!(regex.test(file.type) || regex.test(`.${extName}`))) {
            fm.setInvalids((prev: any) => ({ ...prev, [itemKey]: [`File harus bertipe ${accept}`] }));
          } else {
            fm.setInvalids((prev: any) => {
              const next = { ...prev };
              delete next[itemKey];
              return next;
            });
          }
        });
      }

      fm.setInvalids((prev: any) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };



  /**
   * Render JSX
   */
  const val = fm.getValue(name);
  const files: any[] = isBulk
    ? (Array.isArray(val) ? val : (val ? [val] : []))
    : (val ? [val] : []);

  return (
    <>
      <div className={cn("input-group rounded-xl sm:border sm:shadow sm:p-4 sm:pb-6", className)}>
        {!noLabel && (
          <div className="text-lg font-semibold mb-6 capitalize">{label ?? name} {client.isRequired(validation) && <span className="text-rose-600">*</span>}</div>
        )}

        {/* Hidden file input strictly for opening file picker dialog */}
        <input
          ref={refInput}
          type="file"
          multiple={isBulk}
          style={{ display: "none" }}
          accept={accept}
          disabled={disabled || readOnly}
          onChange={(e) => {
            const newFiles = Array.from(e.target.files ?? []);
            handleAddFiles(newFiles);
            if (onChange) onChange(e);
            if (refInput.current) refInput.current.value = '';
          }}
        />

        {!files.length ? (
          <div
            onDrop={(e) => {
              e.preventDefault();
              if (refDropZone.current) refDropZone.current.style.removeProperty('position');
              const newFiles = Array.from(e.dataTransfer.files ?? []);
              if (!(disabled || readOnly)) handleAddFiles(newFiles);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (refDropZone.current) refDropZone.current.style.position = 'absolute';
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (refDropZone.current && refDropZone.current == e.target) refDropZone.current.style.removeProperty('position');
            }}
          >
            <div className="rounded-2xl border border-dashed border-primary pt-[2rem] pb-[1.5rem] text-center relative overflow-hidden">
              <div ref={refDropZone} className="inset-0 bg-primary/10 transition-all"></div>
              {childrenOnEmpty ?? (
                <>
                  <FileArrowUpIcon className='m-auto text-7xl text-gray-500' />
                  <div className='mt-2 font-semibold'>Seret & lepas file disini</div>
                  <div className='text-sm mt- mb-1 text-gray-600'>atau</div>
                  <div
                    className='btn tracking-widest rounded-lg font-normal relative z-10'
                    onClick={() => !(disabled || readOnly) && refInput.current?.click()}
                  >Pilih File</div>
                </>
              )}
            </div>
          </div>
        ) : (
          <FileAttachmentList
            files={files}
            fm={fm}
            name={name}
            isBulk={isBulk}
            accept={accept}
            disabled={disabled}
            readOnly={readOnly}
            noUnset={noUnset}
            onDelete={(index) => {
              if (!isBulk) {
                if (refInput.current) {
                  (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set)?.call?.(refInput.current, null);
                  refInput.current.dispatchEvent(new Event("change", { bubbles: true }));
                }
                fm.removeValue(name);
              } else {
                const updated = files.filter((_, i) => i !== index);
                if (updated.length === 0) fm.removeValue(name);
                else fm.setValue(name, updated);
              }
            }}
            renderAfter={
              isBulk ? (
                <div
                  className="rounded-lg border border-dashed border-primary/60 py-4 flex gap-1 items-center justify-center cursor-pointer hover:bg-primary/5 transition-colors text-primary relative overflow-hidden"
                  onClick={() => !(disabled || readOnly) && refInput.current?.click()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (refBulkDropZone.current) refBulkDropZone.current.style.removeProperty('position');
                    if (!(disabled || readOnly) && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      handleAddFiles(Array.from(e.dataTransfer.files));
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (refBulkDropZone.current) refBulkDropZone.current.style.position = 'absolute';
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    if (refBulkDropZone.current && refBulkDropZone.current == e.target) refBulkDropZone.current.style.removeProperty('position');
                  }}
                >
                  <div ref={refBulkDropZone} className="inset-0 bg-primary/10 transition-all"></div>
                  <FilePlusIcon className="text-xl relative z-10" weight="regular" />
                  <div className="font-medium relative z-10">Upload File Lain</div>
                </div>
              ) : null
            }
          />
        )}

        {Boolean(fm.invalids?.[name]?.length) && (<div className="invalid-message">{fm.invalids[name][0]}</div>)}
      </div>
    </>
  )
}
