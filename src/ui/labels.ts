import type { Region, Sector } from '../sim/types';

export const SECTOR_LABEL: Record<Sector, string> = {
  government: 'Government loans',
  railway: 'Railways',
  banking: 'Banks',
  shipping: 'Shipping',
  insurance: 'Insurance',
  commodity: 'Commodities',
};

export const REGION_LABEL: Record<Region, string> = {
  britain: 'Britain',
  france: 'France',
  spain: 'Spain',
  russia: 'Russia',
  usa: 'United States',
};
