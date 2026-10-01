import dayjs from "dayjs";
import 'dayjs/locale/id';



export interface typeValidations {
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  max?: number;
  min?: number;
  length?: number;
  allowedTypes?: string[];
  confirmationColumn?: string;
  pattern?: RegExp;
  allowedValues?: any[];
  customValidation?: (value: any) => string | null;
}

export type ReplaceReturnType<T extends (...a: any) => any, TNewReturn> = (...a: Parameters<T>) => TNewReturn;



export default {
  // #################################################### ASSET ####################################################
  // public static
  days: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"],

  // public static
  months: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],

  // public static
  years(startYear: number, endYear?: number) {
    let end = endYear ?? (new Date()).getFullYear();
    const arrayYear: Array<number> = [];
    for (end; end > startYear; end--) {
      arrayYear.push(end);
    }
    return arrayYear;
  },

  // public static
  errorMessages: {
    302: "Halaman akan diredirect!",
    400: "Permintaan tidak valid, silakan periksa kembali data yang dikirim!",
    401: "Silakan login untuk membuka fitur ini!",
    402: "Anda tidak dapat menggunakan role ini, coba gunakan akun atau role lain!",
    403: "Anda tidak memiliki hak akses untuk fitur ini, gunakan akun atau role lain!",
    404: "Data yang tidak ditemukan",
    405: "Metode tidak diizinkan pada endpoint ini",
    408: "Request timeout - Coba lagi nanti",
    409: "Terjadi konflik data - Mungkin data sudah ada sebelumnya",
    422: "Terdapat input yang tidak valid - Silakan periksa kembali isian Anda",
    429: "Terlalu banyak permintaan",
    500: "Terjadi kesalahan pada server",
    502: "Server menerima respon yang tidak valid",
    503: "Layanan tidak tersedia",
    504: "Gateway timeout - Server tidak merespons untuk sementara waktu"
  },



  // #################################################### MUTATOR ####################################################
  // public static
  truncate(text: string, limit = 10) {
    return (text ?? '').length > limit ? text.slice(0, limit) + '...' : (text ?? '')
  },

  // public static
  ucFirst(s: string) {
    return s.charAt(0).toUpperCase() + s.slice(1)
  },

  // public static
  setDigit(n: number | string, len: number) {
    return Number(n).toLocaleString('en-US', { minimumIntegerDigits: len })
  },

  // public static
  toRupiah(n: number) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(n);
  },

  // public static
  toRoman(n: number) {
    if (!n || isNaN(n)) return '';
    const roman: Record<string, number> = { M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1 };
    return Object.entries(roman).reduce((r, [k, v]) => {
      const q = Math.floor(n / v);
      n -= q * v;
      return r + k.repeat(q);
    }, '');
  },

  // public static
  formatFileSize(size: number, decimals: number = 2) {
    if (size === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
    const i = Math.floor(Math.log(size) / Math.log(k));
    const formatted = parseFloat((size / Math.pow(k, i)).toFixed(dm));
    return units[i] ? `${formatted} ${units[i]}` : '-';
  },

  // public static
  toMiliSecond(d: any) {
    if (isNaN(Number(d))) {
      d = new Date(d).getTime();
    } else {
      d = Number(d);
      if (String(d).length === 10) d *= 1000;
    }
    return isNaN(d) ? 0 : d;
  },

  // public static
  toUnixTime(d: any) {
    return Math.floor(this.toMiliSecond(d) / 1000);
  },

  // public static
  formatInputDate(date: any) {
    const epoch = this.toMiliSecond(date);
    if (!Number.isInteger(epoch)) return epoch;
    const dateObj = new Date(epoch);
    let result = String(dateObj.getFullYear());
    result += '-' + String(dateObj.getMonth() + 1).padStart(2, '0');
    result += '-' + String(dateObj.getDate()).padStart(2, '0');
    return result;
  },

  // public static
  formatInputDateTime(date: any) {
    const epoch = this.toMiliSecond(date);
    if (!Number.isInteger(epoch)) return epoch;
    const dateObj = new Date(epoch);
    let result = String(dateObj.getFullYear());
    result += '-' + String(dateObj.getMonth() + 1).padStart(2, '0');
    result += '-' + String(dateObj.getDate()).padStart(2, '0');
    result += 'T' + String(dateObj.getHours()).padStart(2, '0');
    result += ':' + String(dateObj.getMinutes()).padStart(2, '0');
    return result;
  },

  // public static
  formatIndoDate(date: any, format?: string) {
    const milisecond = this.toMiliSecond(date);
    return milisecond ? dayjs(milisecond).locale('id').format(format || 'dddd, D MMMM YYYY') : '';
  },

  // public static
  objectToQueryUrl(obj: Record<string, any>) {
    return Object.entries(obj)
      .filter(([_, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(typeof v === 'object'
        ? JSON.stringify((k == 'filters' && Array.isArray(v))
          ? v.map((prevV) => {
            if (!Array.isArray(prevV) || prevV?.[1] != 'LIKE' || !prevV?.[2]) return prevV;
            return [prevV?.[0], prevV?.[1], (prevV?.[2].startsWith('%') ? prevV?.[2] : `%${prevV[2]}%`)];
          })
          : v)
        : v)}`)
      .join('&') ?? '';
  },

  // public static
  queryUrlToObject(query: string) {
    return (Object.fromEntries(new URLSearchParams(query)))
  },

  // public static
  blobToFile(b64: string, name: string) {
    const bin = atob(b64.split(',')[1]);
    const arr = Uint8Array.from(bin, c => c.charCodeAt(0));
    return new File([arr], name, { type: 'image/png' });
  },

  // public static
  formDataToObject(formData: FormData) {
    const result: Record<string, any> = {};
    formData.forEach((v, k) => result[k] = v);
    return result;
  },

  // public static
  splitFlatKey(name: string) {
    return name.split(/\.|\[|\]/g).filter(Boolean)
  },

  // public static
  objectFlatToNested(flatObject: any) { // Example: { 'profile[id]': 1 } -> { profile: { id: 1 } }
    const result: Record<string, any> = {};
    for (const flatKey in flatObject) {
      let pointerResult = result;
      const keys = this.splitFlatKey(flatKey);
      keys.forEach((key, indexKey) => {
        if (indexKey === keys.length - 1) pointerResult[key] = flatObject[flatKey];
        else {
          const nextKey = keys[indexKey + 1];
          pointerResult[key] ??= ((/^\d+$/.test(nextKey) && Number(nextKey) >= 0) ? [] : {});
          pointerResult = pointerResult[key];
        }
      });
    }
    return result;
  },

  // public static
  getRandomItem(array: Array<any>) {
    return (array[Math.floor(Math.random() * array.length)])
  },

  // public static
  stringToArray(text: string, convertItem?: (item: any) => any, allowDuplicate?: boolean) {
    if (!text) return [];
    let array = [];
    try {
      array = JSON.parse(text);
      if (!Array.isArray(array)) array = [array];
    } catch (error) {
      array = String(text || '').split(',');
      if (convertItem) array = array.map(convertItem);
    }
    return (allowDuplicate ? array : [...new Set<any>(array)]).filter(Boolean) as any[];
  },



  // #################################################### VALIDATION ####################################################
  // validationExamples = {
  //   name: { required: true, typeof: 'string' },
  //   addresses: { required: true, typeof: 'array' },
  //   [`addresses[]`]: { required: true, typeof: 'string' },
  //   [`addresses[1]`]: { required: true, typeof: 'string' },
  // }

  // invalidExample = {
  //   panda: [
  //     ['harus diisi', 'harus bernilai number'],
  //     ['harus diisi', 'harus bernilai number'],
  //   ]
  // }

  // public static
  validatorSingleItem(value: any, validation: typeValidations, forceRequired?: boolean) {
    const messages: string[] = [];
    if (validation) {
      if ((validation.required) || value) {
        if (!value && value != 0 && (forceRequired || (value !== undefined))) messages.push('Field tidak boleh kosong!');
        if ((validation?.maxLength as any) < value?.length) messages.push(`Harus kurang dari ${validation.maxLength} karakter!`);
        if ((validation?.minLength as any) > value?.length) messages.push(`Harus lebih dari ${validation.minLength} karakter!`);
        if ((validation?.max as any) < value?.length) messages.push(`Harus bernilai kurang dari ${validation.max}!`);
        if ((validation?.min as any) > value?.length) messages.push(`Harus bernilai lebih dari ${validation.min}!`);
        if (validation.hasOwnProperty('length') && validation.length != value?.length) messages.push(`Harus berisi ${validation.length} karakter!`);
        // if (validation.confirmationColumn && (value != values?.values?.[validation.confirmationColumn])) {
        //   messages.push(`Input harus sesuai dengan isi kolom konfirmasi!`)
        // }
        if (validation.pattern && !validation.pattern.test(value)) messages.push(`Format tidak sesuai!`);
        if (validation.allowedValues && !validation.allowedValues.includes(value))
          messages.push(`Nilai harus salah satu dari: ${validation.allowedValues.join(', ')}`);
        if (validation.customValidation) {
          const customMessage = validation.customValidation(value);
          if (customMessage) messages.push(customMessage);
        }
      }
    }
    return messages;
  },

  // public static
  validator(values: Record<string, any>, validations: typeValidations, forceRequired?: boolean) {
    const invalids: Record<string, string[]> = {};
    for (const [fieldName, validation] of Object.entries(validations)) {
      const value = this.splitFlatKey(fieldName).reduce((result, current) => (result?.[current]), values);
      const invalidMessages = this.validatorSingleItem(value, validation, forceRequired);
      if (invalidMessages.length) invalids[fieldName] = invalidMessages;
    }
    return invalids;
  }
}
