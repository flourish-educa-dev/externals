'use client'

import { DetailedHTMLProps, ElementType, Fragment, HTMLAttributes, HTMLInputTypeAttribute, ReactNode, RefObject, SubmitEvent, isValidElement, useEffect } from 'react'
import Button from './Button'
import Input from './inputs/Input'
import client, { typeActionApi, useFormManager } from '../utils/client';
import { api, cn } from '../utils/fe';
import { toast } from 'react-toastify'
import { typeSelectProps } from './inputs/Select'
import Confirm from './popups/Confirm'
import { typeInputProps } from './inputs/_types/input'
import { useContextGlobal } from './ContextGlobal';
import { typeInputDateProps } from './inputs/InputDate';



export interface typeFormInputProps extends Omit<typeInputProps, 'fm'> {
  parentProps?: DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>
};
export interface typeFormProps {
  fields: (ReactNode | (typeFormInputProps & typeSelectProps & typeInputDateProps & {
    type?: HTMLInputTypeAttribute | 'select' | 'textarea';
    isBulk?: boolean;
  }))[];
  fm?: ReturnType<typeof useFormManager<any>>;
  id?: string;
  className?: string;
  encType?: 'text/plain' | 'multipart/form-data' | 'application/x-www-form-urlencoded';
  noFooter?: boolean;
  noSubmit?: boolean;
  onSubmit?: (e: SubmitEvent<any>) => any;
  actionApi?: typeActionApi & {
    afterLoad?: (data: Response) => any;
    afterDelete?: (json: Record<string, any>) => any;
    onDelete?: () => any;
  },
  footerElement?: ReactNode;
  ref?: RefObject<any>;
}

export default function Form({
  fields,
  id,
  className,
  encType,
  noFooter,
  onSubmit,
  noSubmit,
  fm: fmExternal,
  actionApi,
  footerElement,
  ref
}: typeFormProps) {
  const { setStatusCode } = useContextGlobal();
  const fm = fmExternal ?? useFormManager();



  /**
   * Function handler
   */
  const handleSubmit = (event: SubmitEvent<any>) => {
    event.preventDefault();
    const invalidMessage = client.validateForm(fm);
    if (invalidMessage) toast.error(invalidMessage);
    else {
      if (onSubmit) onSubmit(event);
      if (actionApi?.url) client.onSubmitOrdinary({ ...actionApi, primaryKeyValue: actionApi.primaryKeyValue ?? fm.values?.id }, fm, event);
    }
  }

  const handleDelete = () => {
    if (actionApi?.onDelete) actionApi.onDelete();
    else if (actionApi?.url) {
      const primaryKeyValue = actionApi.primaryKeyValue ?? fm.values?.id;
      api({ method: 'DELETE', url: actionApi.url, body: { ids: primaryKeyValue } }).then(async (res) => {
        const bodyResponse = await res.json();
        if (res.status == 200) {
          fm.setConfirmDelete(null);
          fm.setValues({}, true);
          fm.setShow(false);
          toast.success(bodyResponse?.message ?? 'Berhasil!');
          actionApi.afterDelete?.(bodyResponse);
        } else {
          toast.error(bodyResponse?.message ?? 'Gagal!');
        }
      });
    } else fm.setConfirmDelete(null);
  }



  /**
   * Use effect
   */
  useEffect(() => {
    if (actionApi?.url && actionApi.primaryKeyValue && fm?.statusCode == 204) {
      fm.setStatusCode(202);
      api({ url: `${actionApi?.url}/${actionApi.primaryKeyValue ?? ''}` }).then(async (res) => {
        const { data, message } = await res.json();
        if (res.status == 200) {
          fm.setStatusCode(200);
          fm.setValues(actionApi?.afterLoad ? actionApi?.afterLoad(res) : data ?? {});
        } else {
          toast.error(message ?? 'Gagal memuat data!');
          if ([401, 403].includes(res.status)) setStatusCode(res.status);
        }
      })
    }
  }, [actionApi]);



  /**
   * Rendered JSX
   */
  const Wrapper: ElementType = noSubmit ? 'div' : 'form';
  return (
    <Wrapper ref={ref} onSubmit={handleSubmit} encType={encType} id={id} className={cn('grid grid-cols-12 gap-x-2 sm:gap-x-4 pb-4', className)}>
      <button className='hidden' type='submit' />
      {(fields as typeFormInputProps[]).map((field, indexField) => {
        if (isValidElement(field)) {
          return (<Fragment key={indexField}>{field}</Fragment>);
        } else {
          const { parentProps, ...fieldProps } = field;
          return (
            <div key={indexField} {...parentProps} className={cn('col-span-12', parentProps?.className)}>
              <Input autoFocus={!indexField} {...fieldProps} fm={fm} readOnly={fm.disable || fm.readOnly || fieldProps?.readOnly} />
            </div>
          );
        }
      })}
      {!noFooter && (!noSubmit || footerElement) && (
        <div className='col-span-full flex gap-2 mt-6 pt-4 border-t'>
          {!(noSubmit || fm.disable) && (<Button id={id ? `btn-submit-${id}` : undefined} children='Simpan' isLoading={fm?.statusCode == 202} />)}
          {footerElement}
        </div>
      )}
      <div className='[&>div]:w-screen [&>div]:h-screen [&>div]:mt-[-4rem] [&>div]:sm:mt-[-2rem] [&>div]:transform-[translateX(-50%)] [&>div]:left-1/2'>
        <Confirm
          show={Boolean(fm.confirmDelete)} toHide={() => fm.setConfirmDelete(null)} onApproved={handleDelete}
          question={`Data terpilih akan dihapus. Apakah anda yakin ingin melakukan hal ini?`}
        />
      </div>
    </Wrapper>
  )
}