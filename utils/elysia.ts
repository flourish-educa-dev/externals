import { Elysia } from "elysia";
import { HTTPException } from "./be";



// #################################################### Hook ####################################################
export const guardedAuth = ({ auth, set }: any) => {
  if (auth.statusCode != 200) {
    set.status = auth.statusCode;
    return auth
  }
}



// #################################################### Midleware ####################################################
export const registerOverrideHttpMethod = (server: any) => {
  (server as Elysia)
    .onRequest(({ request }) => {
      const override = request.headers.get("x-http-method");
      if (override) Object.defineProperty(request, 'method', { value: override.toUpperCase() });
    })
    .onBeforeHandle(async ({ request, query }) => {
      if (request.headers.get("x-http-method")?.toUpperCase() === 'GET' && request.headers.get('content-type')?.includes('application/json')) {
        try {
          const body = await request.clone().json();
          Object.assign(query, body);
        } catch (e) { }
      }
    });
}

export const registerHandleError = (server: any) => {
  (server as Elysia).onError(({ error, set }) => {
    if (error instanceof HTTPException) {
      const { status, ...responseError } = error;
      set.status = status ?? 500;
      return responseError;
    }
  });
}