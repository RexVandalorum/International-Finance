import { japanGeography } from './japan';
import { chinaGeography } from './china';
import { europeGeography } from './europe';
import { indiaGeography } from './india';
import { russiaGeography } from './russia';
import { southAmericaGeography } from './southAmerica';
import type { WorldGeography } from './types';

/** The drawn country of each world map, by scenario. */
export const WORLD_GEOGRAPHY: Record<string, WorldGeography> = {
  'world-south-america': southAmericaGeography,
  'world-europe': europeGeography,
  'world-russia': russiaGeography,
  'world-india': indiaGeography,
  'world-china': chinaGeography,
  'japan-1881': japanGeography,
};
