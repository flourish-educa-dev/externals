import { ChangeEvent, DetailedHTMLProps, HTMLInputTypeAttribute, InputHTMLAttributes, ReactNode } from 'react'
import { typeValidations } from '@/externals/utils/general'
import { useFormManager } from '@/externals/utils/client';



export interface typeInputProps extends Omit<
  DetailedHTMLProps<InputHTMLAttributes<HTMLInputElement>, HTMLInputElement>,
  "type" | "placeholder" | "value" | "onChange"
> {
  placeholder?: ReactNode;
  onChange?: (newVal: ChangeEvent<HTMLInputElement>, index?: any) => any;
  value?: any;
  name?: string;

  fm?: ReturnType<typeof useFormManager<any>>;
  label?: ReactNode;
  noLabel?: boolean;
  isCleanUp?: boolean;
  validation?: typeValidations;
  isFilter?: boolean;
  filterOperator?: 'LIKE' | '=' | '!=' | '<' | '<=' | '>' | '>=' | 'IN' | 'NOT IN' | string;
  filterColumn?: string;
}



export type typeInputType = HTMLInputTypeAttribute | 'select' | 'textarea' | 'file-attachment';