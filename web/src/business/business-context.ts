import { useOutletContext } from 'react-router';
import type { Schemas } from '../api/types';

export type Business = Schemas['ManagedBusiness'];

export interface BusinessContext {
  business: Business;
  /** Shows a saved change everywhere without refetching the list. */
  onChange: (business: Business) => void;
}

export const useBusiness = () => useOutletContext<BusinessContext>();
