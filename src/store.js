import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from './api/apiSlice.js';

// A factory so tests can build a fresh store.
export function makeStore() {
  return configureStore({
    reducer: { [apiSlice.reducerPath]: apiSlice.reducer },
    middleware: (getDefault) => getDefault().concat(apiSlice.middleware),
  });
}

export const store = makeStore();
