'use client'

import { useContext } from 'react';

import { createContext, Dispatch, SetStateAction } from 'react';

export const ContextGlobal = createContext({} as {
  UserAuthed?: typeUserAuthed;
  setUserAuthed: Dispatch<SetStateAction<typeUserAuthed>>;
  StatusCode: number;
  setStatusCode: Dispatch<SetStateAction<number>>;
});

export function useContextGlobal() {
  return useContext(ContextGlobal);
}