'use client'

import { ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useFormManager } from '@/externals/utils/client';
import fe, { api } from '@/externals/utils/fe';
import { ArrowsOutSimpleIcon, FileArrowUpIcon, ImageIcon, SelectionSlashIcon, TrashIcon } from "@phosphor-icons/react"
import { typeInputProps } from "../_types/input";
import ReactCrop, { Crop } from "react-image-crop";
import 'react-image-crop/dist/ReactCrop.css'

export default function InputImage({
  fm,
  noLabel,
  isCleanUp,
  validation,
  aspectRatio,
  childrenOnEmpty,
  autoCrop,

  children,
  className,
  onChange,
  required,
  accept,
  label,
  value,
  name,
  id,

  ...props
}: Omit<typeInputProps, "defaultValue" | "placeholder" | "onSubmit"> & {
  aspectRatio?: number;
  autoCrop?: boolean;
  childrenOnEmpty?: ReactNode
}) {
  const refInput = useRef<HTMLInputElement>(null);
  const refHidenInput = useRef<HTMLInputElement>(null);
  const refDropZone = useRef<HTMLDivElement>(null);
  const refCanvasCrop = useRef<HTMLImageElement>(null);
  const [Crop, setCrop] = useState<Crop>();
  const [TmpImage, setTmpImage] = useState<File | undefined>(undefined);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  if (!fm) fm = useFormManager();
  if (!name) name = useId();
  const currentValue = fm.getValue(name);
  const fileName = TmpImage?.name || (typeof currentValue === 'string' ? currentValue.split('/').pop() : currentValue?.name);

  // Memoized object URL to prevent infinite re-renders and memory leaks
  const tmpImageUrl = useMemo(() => {
    if (TmpImage instanceof File) {
      return URL.createObjectURL(TmpImage);
    }
    return undefined;
  }, [TmpImage]);

  useEffect(() => {
    return () => {
      if (tmpImageUrl) {
        URL.revokeObjectURL(tmpImageUrl);
      }
    };
  }, [tmpImageUrl]);

  const handleFileSelect = useCallback((blobFile?: File) => {
    if (!blobFile) {
      if (required) {
        fm.setInvalids((prev) => ({ ...prev, [name]: ["Field tidak boleh kosong!"] }));
      }
      return;
    }
    const invalids: string[] = [];
    if (accept) {
      const rule = accept.replaceAll(" ", "").replaceAll(",", "|").replaceAll("/*", "[/*]");
      const extName = blobFile.name.split(".").pop() ?? "";
      if (!(new RegExp(rule).test(blobFile.type) || new RegExp(rule).test(`.${extName}`))) {
        invalids.push(`File harus bertipe ${accept}`);
      }
    }
    setCrop(undefined);
    setTmpImage(blobFile);
    fm.setValue(name, blobFile);
    if (JSON.stringify(invalids) !== JSON.stringify(fm.invalids?.[name])) {
      fm.setInvalids((prev) => ({ ...prev, [name]: invalids }));
    }
    if (refInput.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(blobFile);
      refInput.current.files = dataTransfer.files;
    }
  }, [accept, required, name, fm]);

  /**
   * Function handler
   */
  const onCrop = useCallback((cropToApply?: Crop) => {
    if (!cropToApply || !refCanvasCrop.current) return;
    const img = refCanvasCrop.current;

    const val = fm.getValue(name);
    let resultFileName = `${name}.png`;
    if (val instanceof File) resultFileName = val.name.replace(/\.[^/.]+$/, '') + '.png';
    if (val && typeof val === 'string') resultFileName = (val.split("/").pop() as string).replace(/\.[^/.]+$/, '') + '.png';

    const scaleX = img.naturalWidth / 100;
    const scaleY = img.naturalHeight / 100;
    const cropWidth = Math.round(Number(cropToApply.width) * scaleX);
    const cropHeight = Math.round(Number(cropToApply.height) * scaleY);
    if (!cropWidth || !cropHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        Number(cropToApply.x) * scaleX,
        Number(cropToApply.y) * scaleY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight
      );

      const base64Image = canvas.toDataURL("image/png");
      const newValue = fe.blobToFile(base64Image, resultFileName);
      if (newValue && newValue !== val) {
        fm.setValue(name, newValue);
        if (refInput.current) {
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(newValue);
          refInput.current.files = dataTransfer.files;
        }
      }
    }
  }, [fm, name]);

  /**
   * Use effect
   */
  useEffect(() => {
    const prevName = name;
    if (validation) fm.validations.current[name] = validation;
    return () => { delete fm.validations.current[prevName] }
  }, [validation, name]);

  useEffect(() => {
    let newValue = value;
    let variableEffect = 'value';
    if (value === undefined) {
      newValue = currentValue;
      variableEffect = 'fm';
    }
    if (!newValue || newValue instanceof File) {
      if (refInput.current && refInput.current?.files?.[0]?.name !== newValue?.name) {
        if (newValue instanceof File) {
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(newValue);
          refInput.current.files = dataTransfer.files;
        } else (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set)?.call?.(refInput.current, null);
        if (variableEffect === 'value') refInput.current.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (TmpImage?.name !== newValue?.name) setTmpImage(newValue);
    } else if (typeof newValue === 'string') {
      let fetchUrl = newValue;
      if (fetchUrl.startsWith('/api/storage')) {
        fetchUrl = `/kurikulum${fetchUrl}`;
      }
      api({ url: fetchUrl }).then(async (res) => {
        if (res.status === 200) {
          const blob = await res.blob();
          const loadedFile = new File([blob], newValue.split("/").pop() as string, { type: blob.type });
          setTmpImage(loadedFile);
          if (refInput.current) {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(loadedFile);
            refInput.current.files = dataTransfer.files;
          }
        }
      }).catch(() => {});
    }
  }, [value, currentValue]);

  useEffect(() => () => {
    if (isCleanUp) {
      fm.removeValue(name);
      delete fm.validations.current[name];
    }
  }, []);

  useEffect(() => {
    setCrop(undefined);
  }, [TmpImage]);

  useEffect(() => {
    if (isPreviewOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsPreviewOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isPreviewOpen]);

  /**
   * Render JSX
   */
  return (
    <>
      <input
        ref={refInput}
        type="file"
        id={id ?? name}
        name={name}
        style={{ display: "none" }}
        accept={accept ?? 'image/*'}
        required={required}
        {...props}
      />

      <input
        ref={refHidenInput}
        type="file"
        onChange={(e) => {
          const blobFile = e.target.files?.[0];
          handleFileSelect(blobFile);
          if (onChange) onChange(e);
        }}
        style={{ display: "none" }}
        accept={accept ?? 'image/*'}
        required={required}
      />

      {currentValue ? (
        <div className="border rounded-xl overflow-hidden">
          <div className="flex items-center p-2 @container/input-control bg-slate-50 border-b">
            <div
              className="text-sm hidden @min-[24rem]/input-control:block max-w-[12rem] truncate font-medium text-slate-700"
              title={fileName}
            >
              {fileName}
            </div>
            <div className="flex ml-auto items-center gap-1">
              {Boolean(!autoCrop && Crop) && (
                <div
                  className="btn-flat rounded-md h-[1.75rem] px-2 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                  onClick={() => {
                    setCrop(undefined);
                    if (TmpImage) fm.setValue(name, TmpImage);
                  }}
                >
                  <SelectionSlashIcon weight='bold' className='text-xs' />
                  <div className="text-2xs font-medium">Cancel</div>
                </div>
              )}
              <div
                className="btn-flat rounded-md h-[1.75rem] px-2 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                onClick={() => refHidenInput.current?.click()}
                title="Ganti Gambar"
              >
                <FileArrowUpIcon weight='bold' className='text-xs' />
                <div className="text-2xs font-medium">Ganti</div>
              </div>
              {(currentValue instanceof File || TmpImage instanceof File || typeof currentValue === 'string') && (
                <div
                  className="btn-flat rounded-md h-[1.75rem] px-2 hover:bg-slate-200 flex items-center gap-1 cursor-pointer"
                  onClick={() => setIsPreviewOpen(true)}
                  title="Preview"
                >
                  <ArrowsOutSimpleIcon weight='bold' className='text-xs' />
                  <div className="text-2xs font-medium">Preview</div>
                </div>
              )}
              <div
                className="btn-flat rounded-md h-[1.75rem] px-2 text-rose-600 hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
                onClick={() => {
                  fm.setValue(name, undefined);
                  setTmpImage(undefined);
                  setCrop(undefined);
                  if (refHidenInput.current) refHidenInput.current.value = '';
                  if (refInput.current) (Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set)?.call?.(refInput.current, null);
                }}
                title="Hapus"
              >
                <TrashIcon weight='bold' className='text-xs' />
                <div className="text-2xs font-medium">Hapus</div>
              </div>
            </div>
          </div>
          <div>
            {tmpImageUrl ? (
              <ReactCrop
                crop={Crop}
                onComplete={(_, percentCrop) => onCrop(percentCrop)}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                keepSelection
                minHeight={20}
                minWidth={20}
                aspect={aspectRatio}
              >
                <img
                  ref={refCanvasCrop}
                  alt="Foto yang diunggah"
                  src={tmpImageUrl}
                  onLoad={(e) => {
                    if (autoCrop && !Crop) {
                      const { naturalWidth, naturalHeight } = e.currentTarget;
                      let newCrop: Crop;
                      if (!aspectRatio) {
                        newCrop = { unit: "%", x: 0, y: 0, width: 100, height: 100 };
                      } else {
                        const imageAspect = naturalWidth / naturalHeight;
                        let width = 100;
                        let height = 100;
                        if (imageAspect > aspectRatio) {
                          width = 100 * (aspectRatio / imageAspect);
                        } else {
                          height = 100 * (imageAspect / aspectRatio);
                        }
                        const x = (100 - width) / 2;
                        const y = (100 - height) / 2;
                        newCrop = { unit: "%", x, y, width, height };
                      }
                      setCrop(newCrop);
                      setTimeout(() => onCrop(newCrop), 100);
                    }
                  }}
                />
              </ReactCrop>
            ) : (
              <div className="flex items-center justify-center aspect-video bg-gray-100">
                <ImageIcon className="text-6xl text-gray-400" />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          onDrop={(e) => {
            e.preventDefault();
            if (refDropZone.current) refDropZone.current.style.removeProperty('position');
            const file = e.dataTransfer.files?.[0];
            if (file) {
              handleFileSelect(file);
              if (onChange) {
                const syntheticEvent = { target: { files: e.dataTransfer.files } } as any;
                onChange(syntheticEvent);
              }
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (refDropZone.current) refDropZone.current.style.position = 'absolute';
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (refDropZone.current && refDropZone.current === e.target) refDropZone.current.style.removeProperty('position');
          }}
        >
          <div
            className="rounded-2xl border border-dashed border-primary text-center relative overflow-hidden cursor-pointer hover:bg-primary/5 transition-colors"
            onClick={() => refHidenInput.current?.click()}
          >
            <div ref={refDropZone} className="inset-0 bg-primary/10 pointer-events-none"></div>
            {childrenOnEmpty ?? (<>
              <FileArrowUpIcon className='m-auto text-7xl text-gray-500 mt-[2rem]' />
              <div className='mt-2 font-semibold text-slate-700'>Seret & lepas gambar disini</div>
              <div className='text-sm my-1 text-gray-500'>atau</div>
              <div
                className='btn tracking-widest rounded-lg font-normal mb-[1.5rem]'
                onClick={(e) => {
                  e.stopPropagation();
                  refHidenInput.current?.click();
                }}
              >Pilih Gambar</div>
            </>)}
          </div>
        </div>
      )}
      {Boolean(fm?.invalids?.[name]?.[0]) && (<div className="invalid-message">{fm.invalids?.[name]?.[0]}</div>)}
      {isPreviewOpen && typeof window !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-9999 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none"
          onClick={() => setIsPreviewOpen(false)}
        >
          <img
            src={
              tmpImageUrl || (typeof currentValue === 'string' ? (currentValue.startsWith('/api/storage') ? `/kurikulum${currentValue}` : currentValue) : '')
            }
            alt="Preview Fullscreen"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl transition-transform duration-200"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}
    </>
  )
}