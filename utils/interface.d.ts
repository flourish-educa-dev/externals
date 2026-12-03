declare module '@/internals/extensionExternals' {
  export const onErrorFetch: ((res: Response, ctx: Record<string, any>) => any) | undefined;
}