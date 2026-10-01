import fe, { api } from "./fe";
import { Dispatch, SubmitEvent, SetStateAction, useCallback, useRef, useState, useEffect } from "react";
import { toast } from "react-toastify";
import { typeValidations } from "./general";



export interface typeActionApi {
  url: string;
  primaryKeyValue?: string | number;
  method?: string;
  preSubmit?: (data: FormData) => any;
  afterSubmit?: (json: Record<string, any>) => any;
}



function createSetterStateNested<T extends Record<string, any>>(setState: Dispatch<SetStateAction<T>>) {
  return <K extends keyof T | string>(name: string, newValue: T[K] | ((prevValue: T[K]) => T[K])) => {
    if (!name) return;
    setState((prev) => {
      const fieldNames = fe.splitFlatKey(name);
      const newValues = ({ ...(prev ?? {}) });
      let pointerNewValues: Record<string, any> = newValues;
      fieldNames.forEach((fieldName, indexFieldName) => {
        if (indexFieldName >= (fieldNames.length - 1)) return;
        if (typeof pointerNewValues?.[fieldName] != 'object' || pointerNewValues?.[fieldName] === null) {
          const nextFieldName = fieldNames[indexFieldName + 1];
          pointerNewValues[fieldName] = (/^\d+$/.test(nextFieldName) && Number(nextFieldName) >= 0) ? [] : {};
        }
        pointerNewValues = pointerNewValues[fieldName];
      });

      const lastFieldName = String(fieldNames[fieldNames.length - 1]);
      if (typeof newValue == 'function') pointerNewValues[lastFieldName] = (newValue as any)(pointerNewValues[lastFieldName]);
      else pointerNewValues[lastFieldName] = newValue;
      return newValues as T;
    });
  };
};

// export interface typeUseFormManager<T = any> {
//   values: T;
//   setValues: (newValues: T | ((prevValue: T) => T), reset?: boolean | undefined) => void;
//   invalids: Record<string, string[]>;
//   setInvalids: Dispatch<SetStateAction<Record<string, string[]>>>;
//   statusCode: number;
//   setStatusCode: Dispatch<SetStateAction<number>>;
//   show: boolean;
//   setShow: (newShow: boolean | ((prevValue: boolean) => boolean), readOnly?: boolean, reset?: boolean) => void;
//   readOnly: boolean;
//   setReadOnly: Dispatch<SetStateAction<boolean>>;
//   disable: boolean;
//   setDisable: Dispatch<SetStateAction<boolean>>;
//   validations: RefObject<Record<string, typeValidations>>;
//   setValue: (name: string, newValue: any | ((prevValue: any) => any)) => void;
//   getValue: (name: string) => any;
//   removeValue: (name: string, ignoreRemoveInvalidMessage?: boolean) => void;
//   setInvalid: (name: string, newValue: string[] | ((prevValue: string[]) => string[])) => void;
//   confirmDelete: T | null;
//   setConfirmDelete: Dispatch<SetStateAction<T | null>>;
//   defaultValue: RefObject<T>;
//   btnSubmit: RefObject<HTMLButtonElement | null>;
// }
export function useFormManager<T extends Record<string, any>>(defaultValues = {} as T) {
  const [values, setValues] = useState(defaultValues as T);
  const [invalids, setInvalids] = useState<Record<string, string[]>>({});
  const [statusCode, setStatusCode] = useState(200);
  const [show, setShow] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [disable, setDisable] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<T | null>(null);
  const validations = useRef<Record<string, typeValidations>>({});
  const defaultValue = useRef({} as T);
  const id = useRef('');
  const isRestored = useRef(false);
  // const btnSubmit = useRef<HTMLButtonElement>(null);

  const setInvalid = useCallback(createSetterStateNested(setInvalids), [setInvalids]);
  const setValue = useCallback(createSetterStateNested(setValues), [setValues]);
  const removeValue = useCallback((name: string, ignoreRemoveInvalidMessage?: boolean) => {
    setValues((prev) => {
      const fieldNames = fe.splitFlatKey(name);
      let lastFieldName = String(fieldNames.pop() ?? "");
      const newValues = { ...(prev ?? {}) };
      let pointerRemovedValue: Record<string, any> = newValues;
      for (const fieldName of fieldNames) {
        if (typeof pointerRemovedValue?.[fieldName] != 'object' || pointerRemovedValue?.[fieldName] === null)
          return prev;
        if (Array.isArray(pointerRemovedValue[fieldName]))
          pointerRemovedValue[fieldName] = [...pointerRemovedValue[fieldName]];
        else pointerRemovedValue[fieldName] = { ...pointerRemovedValue[fieldName] };
        pointerRemovedValue = pointerRemovedValue[fieldName];
      };
      if (Array.isArray(pointerRemovedValue)) {
        let index = Number(lastFieldName);
        if (index >= 0 && index < pointerRemovedValue.length) {
          if (index == (pointerRemovedValue.length - 1)) {
            for (index; index > 0; index--) if (pointerRemovedValue[index - 1] !== undefined) break;
            pointerRemovedValue.splice(index);
          } else pointerRemovedValue.splice(index, 1);
        }
      } else if (typeof pointerRemovedValue == 'object' && pointerRemovedValue !== null)
        delete pointerRemovedValue[lastFieldName];
      return newValues as T;
    });
    if (!ignoreRemoveInvalidMessage) {
      setInvalids((prev) => {
        delete prev[name];
        return { ...(prev ?? {}) };
      })
    }
  }, [setValues]);
  const getValue = (name: string) => fe.splitFlatKey(name).reduce((result, current) => (result?.[current]), values as any);

  useEffect(() => {
    if (!id.current) return;
    try {
      const sid = sessionStorage.getItem('SID');
      if (!sid) return;
      const stored = localStorage.getItem('formManagerValues');
      const parsed = stored ? JSON.parse(stored) : {};
      if (!isRestored.current) {
        const savedValues = parsed?.[sid]?.[id.current];
        if (savedValues) setValues((prev) => ({ ...(prev ?? {}), ...savedValues }));
        isRestored.current = true;
      } else {
        localStorage.setItem('formManagerValues', JSON.stringify({
          ...parsed,
          [sid]: { ...(parsed?.[sid] ?? {}), [id.current]: values }
        }));
      }
    } catch (e) {
      console.error('Failed to sync form values with localStorage:', e);
    }
  }, [values]);

  useEffect(() => {
    if (!id.current) return;
    const handleUnload = () => {
      try {
        const sid = sessionStorage.getItem('SID');
        const stored = localStorage.getItem('formManagerValues');
        if (sid && stored) {
          const parsed = JSON.parse(stored);
          if (parsed[sid]) {
            delete parsed[sid][id.current];
            if (Object.keys(parsed[sid]).length === 0) delete parsed[sid];
            localStorage.setItem('formManagerValues', JSON.stringify(parsed));
          }
        }
      } catch (e) { }
    };
    window.addEventListener('unload', handleUnload);
    return () => window.removeEventListener('unload', handleUnload);
  }, []);

  return {
    values,
    setValues: (newValues: T | ((prevValue: T) => T), reset?: boolean) => {
      setValues((prev) => {
        let implementedValues = newValues as T;
        if (typeof newValues == 'function') implementedValues = newValues(prev);
        if (reset) {
          defaultValue.current = implementedValues;
          setInvalids({});
        }
        return implementedValues;
      });
    },
    invalids, setInvalids,
    statusCode, setStatusCode,
    show,
    setShow: (newShow: boolean | ((prevValue: boolean) => boolean), readOnly?: boolean, reset?: boolean) => {
      setShow(newShow);
      if (readOnly !== undefined) setReadOnly(readOnly);
      if (reset) {
        defaultValue.current = {} as T;
        setValues({} as T);
        setInvalids({});
      };
    },
    readOnly, setReadOnly,
    disable, setDisable,
    validations,
    setValue, getValue, removeValue,
    defaultValue, setInvalid,
    confirmDelete, setConfirmDelete,
    id,// btnSubmit,
  };
};

const client = {

  isRequired(validation: any) {
    return (validation?.required);
  },

  validateInput(fm: ReturnType<typeof useFormManager<any>>, fieldName: string) {
    const value = fe.splitFlatKey(fieldName).reduce((result, current) => (result?.[current]), fm.values);
    if (value === undefined) {
      if (fm.invalids[fieldName]) {
        fm.setInvalids(({ ...prev }) => {
          delete prev?.[fieldName];
          return prev;
        });
      }
      return;
    }
    const newInvalidMessages = fe.validatorSingleItem(value, fm.validations.current[fieldName]);
    if (JSON.stringify(newInvalidMessages) != JSON.stringify(fm.invalids[fieldName])) {
      fm.setInvalids(({ ...prev }) => {
        delete prev[fieldName];
        if (newInvalidMessages.length) prev[fieldName] = newInvalidMessages;
        return prev;
      });
    }
  },

  validateForm(fm: ReturnType<typeof useFormManager<any>>, forceRequired?: boolean) {
    const invalids = fe.validator(fm.values, fm.validations.current, forceRequired);
    fm.setInvalids(invalids);
    const invalidFields = Object.keys(invalids);
    return invalidFields.length ? `Kolom ${invalidFields[0]} ${invalidFields.length > 1 ? `dan ${invalidFields.length - 1} lainnya ` : ''}masih invalid!` : null;
  },

  onSubmitOrdinary(actionApi: typeActionApi, fm?: ReturnType<typeof useFormManager<any>>, event?: SubmitEvent<HTMLFormElement>) {
    event?.preventDefault();
    fm?.setStatusCode(202);
    const formData = event?.target ? new FormData(event.target) : null;
    api({
      url: actionApi.primaryKeyValue ? `${actionApi?.url}/${actionApi.primaryKeyValue}` : actionApi?.url,
      method: actionApi?.method ?? ((actionApi.primaryKeyValue ?? fm?.values?.id) ? 'PUT' : 'POST'),
      body: formData ? (actionApi.preSubmit ? actionApi.preSubmit(formData) : formData) : undefined
    }).then(async (res) => {
      fm?.setStatusCode(res.status);
      const bodyResponse = await res.json();
      if (res.status == 200) actionApi.afterSubmit?.(bodyResponse);
      else {
        const { invalids, message } = bodyResponse;
        toast.error(message);
        if (invalids) fm?.setInvalids((prev: any) => ({ ...prev, ...invalids }));
      }
    });
  },

  getScrollBoundary(selector: string, position: 'top' | 'bottom') {
    const [isReached, setIsReached] = useState(false);

    useEffect(() => {
      const element = document.querySelector(selector);
      if (!element) return;
      const handleScroll = () => {
        let reached = false;
        if (position === 'bottom') {
          const { scrollTop, scrollHeight, clientHeight } = element;
          reached = Math.abs(scrollHeight - clientHeight - scrollTop) < 1;
        } else reached = element.getBoundingClientRect().top <= 0;
        setIsReached((prev) => (prev !== reached ? reached : prev));
      };
      handleScroll();
      document.addEventListener('scroll', handleScroll);
      return () => document.removeEventListener('scroll', handleScroll);
    }, [selector, position]);

    return isReached;
  },

  getScreenWidth() {
    const [screenWidth, setScreenWidth] = useState(0);
    useEffect(() => {
      setScreenWidth(window.innerWidth);
      const handleResize = () => setScreenWidth(window.innerWidth);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);
    return screenWidth;
  },
};



export default client;