
import GeneralUtils from './general';
import clsx, { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
const STORE_NAME = 'apiCache';
const memoryCache: Record<string, { response: Response, expiredAt: number }> = {};




// #################################################### CORE FUNCTION ####################################################
// private static 
function openDB(): Promise<IDBDatabase> {
  const DB_NAME = 'ApiCacheDB';
  const DB_VERSION = 1;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'url' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
} // ,

// public static 
async function apiGetCache(url: string, cacheType: typeApiProps['cacheType']): Promise<Response | null> {
  const now = Date.now();

  if (cacheType === 'indexedDB') {
    const db = await openDB();
    return new Promise((resolve) => {
      const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(url);
      request.onsuccess = () => {
        const cached = request.result;
        if (cached && cached.expiredAt > now) {
          resolve(new Response(cached.body, {
            status: cached.status,
            statusText: cached.statusText,
            headers: new Headers(cached.headers),
          }));
        } else {
          db.transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).delete(url)
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } else if (cacheType === 'localStorage' || cacheType === 'sessionStorage') {
    try {
      const cached = JSON.parse(window[cacheType].getItem(url) || 'null');
      if (cached) {
        if (cached.expiredAt > now) {
          return (new Response(cached.body, {
            status: cached.status,
            statusText: cached.statusText,
            headers: new Headers(cached.headers),
          }));
        }
        else window[cacheType].removeItem(url);
      }
    } catch (error) { }
  } else {
    const cached = memoryCache[url];
    if (cached) {
      if (cached.expiredAt > now) return cached.response.clone();
      else delete memoryCache[url];
    }
  }
  return null;
} // ,

// public static 
async function apiSetCache(url: string, res: Response, cacheType: typeApiProps['cacheType'], staleTime: number): Promise<void> {
  const expiredAt = Date.now() + staleTime * 1000;

  if (["sessionStorage", "localStorage", "indexedDB"].includes(cacheType as any)) {
    const dataCached = {
      url, expiredAt, status: res.status, statusText: res.statusText,
      body: await res.text(),
      headers: Object.fromEntries(res.headers.entries()),
    }
    if (cacheType === 'localStorage' || cacheType === 'sessionStorage') {
      window[cacheType].setItem(url, JSON.stringify(dataCached));
    } else (await openDB()).transaction(STORE_NAME, 'readwrite').objectStore(STORE_NAME).put(dataCached);
  } else memoryCache[url] = { response: res.clone(), expiredAt };
} // ,



export type typeApiProps = Omit<RequestInit, 'body'> & {
  body?: BodyInit | Record<string, any>;
  url: string;
  objParams?: Record<string, any>;
  /**
   * Seconds as param when cache need to refresh.
   * @unit seconds
   */
  staleTime?: number;
  cacheType?: 'memory' | 'sessionStorage' | 'localStorage' | 'indexedDB';
  extension?: any;
}



// #################################################### VERY SHORTHAND ####################################################
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
};

let onErrorFetch: any = undefined;
export async function api({ url, objParams, body, method, headers, staleTime = 0, cacheType, extension, ...props }: typeApiProps) {
  // Setup var
  url = url + (url.includes('?') ? '&' : '?') + (objParams ? fe.objectToQueryUrl(objParams) : '');
  const cacheName = url + "<||>" + window.location.search;

  // Check cache
  if (staleTime > 0) {
    const cachedResponse = await apiGetCache(cacheName, cacheType);
    if (cachedResponse) return cachedResponse;
  }

  // Set content type
  const defaultHeaders: Record<string, any> = { 'x-client-query': window.location.search }
  if (body && !(body instanceof FormData)) {
    defaultHeaders['Accept'] = 'application/json';
    defaultHeaders['Content-Type'] = 'application/json';
    if (typeof (body) == "object") body = JSON.stringify(body);
  }

  // Fething server
  const response = fetch(url, { ...props, method: (method ?? 'get'), body, headers: { ...defaultHeaders, ...(headers || {}) } });

  // Pre return
  const res = await response
  if (res.status == 200 && staleTime > 0) await apiSetCache(cacheName, res.clone(), cacheType, staleTime);
  if (!onErrorFetch) {
    try {
      const extensionExternals = await import('../../internals/extensionExternals');
      if (extensionExternals?.onErrorFetch) onErrorFetch = extensionExternals.onErrorFetch;
    } catch (error) { }
  }
  if (onErrorFetch) await onErrorFetch(res, { url, objParams, body, method, headers, staleTime, cacheType, extension });

  // Return data
  return response;
};



const fe = {
  ...GeneralUtils,

  // #################################################### DOWNLOADER ####################################################
  // public static 
  printWindow(html: string) {
    const printWindow = window.open();
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
      printWindow.close();
    }
  },

  // public static 
  downloadFile(file: Blob, fileName: string) {
    const urlFile = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = urlFile
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(urlFile);
  },



  // #################################################### EVENT ####################################################
  // triger change input. note: should acomoder input checkbox & text
  changeAttr(target: any, attribute: string, value: any) {
    if (!target) return null;
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, attribute)?.set?.call?.(target, value);
    target.dispatchEvent(new Event('change', { bubbles: true }));
  },

  setCaretPosition(el: Node, position?: "end" | "start") {
    if (!el) return;
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(position == "start");
    selection.removeAllRanges();
    selection.addRange(range);
  },
}


export default fe;