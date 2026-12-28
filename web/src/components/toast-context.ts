import { createContext, useContext } from 'react';

export const ToastContext = createContext<(message: string) => void>(() => {});

/** Announces a short confirmation. Errors belong next to what failed instead. */
export const useToast = () => useContext(ToastContext);
