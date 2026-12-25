// The country's prices over the century. Wages, iron, fuel and building follow
// them, not one way only: cheap in the hard forties, doubled by the war, worn
// down year by year to the bottom of 1896, then dearer again, and doubled once
// more by the Great War. A game opening in another year than its map's starts
// at that year's prices, and every January the year's change is passed on.

import { type Nation } from './era';
import { hash } from './executives';
import type { RailGameState } from './railGame';

/**
 * Wholesale prices, 1910–14 = 100: the Warren–Pearson index for the United
 * States, the Rousseaux and Sauerbeck figures for Britain, and Jacobs and
 * Richter's (1913 = 100) for Germany, carried on to 1950 with the Bureau of
 * Labor Statistics, the Statist and the Reich's statistical office. Rounded; the
 * game takes only the movement from year to year.
 */
const INDEX: Record<Nation, [number, number][]> = {
  us: [
    [1830, 91], [1834, 90], [1836, 114], [1837, 115], [1839, 112], [1840, 95], [1842, 82], [1843, 75], [1845, 83], [1847, 90],
    [1849, 82], [1850, 84], [1852, 88], [1854, 108], [1855, 110], [1857, 111], [1858, 93], [1859, 95], [1860, 93], [1861, 89],
    [1862, 104], [1863, 133], [1864, 193], [1865, 185], [1866, 174], [1867, 162], [1868, 158], [1869, 151], [1870, 135], [1871, 130],
    [1872, 136], [1873, 133], [1874, 126], [1875, 118], [1876, 110], [1877, 106], [1878, 91], [1879, 90], [1880, 100], [1881, 103],
    [1882, 108], [1883, 101], [1884, 93], [1885, 85], [1886, 82], [1887, 85], [1888, 86], [1889, 81], [1890, 82], [1891, 82],
    [1892, 76], [1893, 78], [1894, 70], [1895, 71], [1896, 67], [1897, 67], [1898, 70], [1899, 75], [1900, 82], [1902, 86],
    [1905, 86], [1907, 95], [1909, 99], [1910, 103], [1912, 101], [1913, 102], [1914, 98], [1915, 101], [1916, 127], [1917, 177],
    [1918, 194], [1919, 202], [1920, 226], [1921, 143], [1922, 141], [1923, 147], [1924, 143], [1925, 151], [1926, 146], [1927, 139],
    [1928, 141], [1929, 139], [1930, 126], [1931, 107], [1932, 95], [1933, 96], [1934, 109], [1935, 117], [1936, 118], [1937, 126],
    [1938, 115], [1939, 113], [1940, 115], [1941, 127], [1942, 144], [1943, 151], [1944, 152], [1945, 154], [1946, 177], [1947, 222],
    [1948, 241], [1949, 226], [1950, 236],
  ],
  gb: [
    [1830, 98], [1835, 95], [1839, 114], [1840, 112], [1842, 99], [1843, 90], [1845, 95], [1847, 107], [1849, 85], [1850, 80],
    [1851, 79], [1853, 95], [1854, 104], [1857, 105], [1860, 99], [1865, 101], [1870, 96], [1873, 111], [1875, 96], [1879, 83],
    [1880, 88], [1885, 72], [1890, 72], [1895, 62], [1896, 61], [1900, 75], [1905, 72], [1910, 78], [1913, 85], [1915, 108],
    [1917, 175], [1920, 251], [1921, 155], [1922, 131], [1925, 136], [1929, 115], [1930, 97],
    [1931, 84], [1932, 81], [1933, 80], [1935, 84], [1936, 90], [1937, 102], [1938, 93], [1939, 95], [1940, 130], [1941, 145],
    [1942, 155], [1943, 160], [1945, 170], [1947, 200], [1950, 260],
  ],
  // After the Bank of Japan's wholesale prices and the older Tokyo series joined to them, rounded. The paper money of the civil war is taken in from 1881.
  jp: [
    [1877, 36], [1879, 44], [1880, 49], [1881, 51], [1882, 47], [1883, 38], [1884, 36], [1886, 35], [1887, 36], [1888, 37], [1889, 38], [1890, 41],
    [1891, 39], [1892, 40], [1893, 41], [1894, 44], [1895, 47], [1896, 51], [1897, 56], [1898, 59], [1900, 64], [1901, 61], [1903, 66], [1904, 69],
    [1905, 74], [1907, 82], [1909, 76], [1911, 80], [1913, 85], [1914, 81], [1915, 82], [1916, 99], [1917, 125], [1918, 163], [1919, 200], [1920, 220],
    [1921, 170], [1923, 169], [1924, 175], [1925, 171], [1926, 152], [1929, 141], [1930, 116], [1931, 98], [1932, 109], [1933, 125], [1935, 131], [1936, 136],
    [1937, 166], [1938, 175], [1939, 193], [1940, 217], [1941, 232], [1942, 253], [1943, 270], [1944, 307], [1945, 460],
  ],
  // After Jacobs and Richter, rounded. The hunger years of 1846 and 1847 stand out.
  de: [
    [1830, 72], [1835, 68], [1840, 74], [1844, 72], [1845, 76], [1847, 90], [1848, 74], [1850, 69], [1852, 77], [1854, 93],
    [1856, 98], [1857, 99], [1858, 88], [1860, 90], [1865, 89], [1868, 92], [1870, 92], [1873, 120], [1875, 107], [1879, 88],
    [1882, 89], [1886, 73], [1890, 84], [1895, 72], [1900, 90], [1905, 86], [1910, 93], [1913, 100], [1914, 106],
    // The war, then gold-mark prices from 1924: the great inflation is left out, since the game's books cannot hold it.
    [1916, 153], [1918, 217], [1920, 150], [1924, 137], [1925, 142], [1927, 138], [1929, 137], [1930, 125], [1931, 111],
    [1932, 97], [1933, 93], [1935, 101], [1937, 106], [1939, 107], [1942, 114], [1945, 120], [1950, 190],
  ],
};

/**
 * How much of a move in wholesale prices reaches a railroad's costs. Wages and
 * contracts are stickier than the price of wheat: from 1865 to 1880 wholesale
 * prices nearly halved, while a road's costs fell about a quarter.
 */
export const PRICE_PASS = 0.5;

/** How far a year's random move in prices may go, when history is the dice's. */
const RANDOM_SWING = 0.045;
/** How strongly random prices drift back toward where the game opened. */
const RANDOM_PULL = 0.15;

export function priceIndex(country: Nation, year: number): number {
  const t = INDEX[country];
  if (year <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [y1, v1] = t[i]!;
    if (year <= y1) {
      const [y0, v0] = t[i - 1]!;
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return t[t.length - 1]![1];
}

/** A railroad's costs in one year against another, as far as prices pass through to them. */
export function priceRatio(country: Nation, from: number, to: number): number {
  if (from === to) return 1;
  return Math.pow(priceIndex(country, to) / priceIndex(country, from), PRICE_PASS);
}

/** A standard normal number that depends only on the strings given. */
function normal(key: string): number {
  const u = Math.max(1e-9, hash(`${key}|a`));
  const v = hash(`${key}|b`);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * This January's change in the price level: the year's history, or, when the
 * dice make history, a wander that drifts back toward where the game opened.
 */
export function yearlyPriceChange(state: Pick<RailGameState, 'year' | 'seed' | 'sandbox' | 'priceDrift' | 'priceOpen'>, country: Nation): number {
  if (state.sandbox?.chance) {
    const from = (state.priceDrift ?? 1) / (state.priceOpen ?? 1);
    const k = Math.exp(RANDOM_SWING * normal(`${state.seed}|prices|${state.year}`) - RANDOM_PULL * Math.log(from));
    return Math.round(k * 10000) / 10000;
  }
  return priceRatio(country, state.year - 1, state.year);
}

/**
 * What building costs against the map's opening year: track, depots, bridges
 * and second tracks follow the price level. A game that keeps the old steady
 * fall in costs, or Railroad Fever on its own calendar, builds at the map's prices.
 */
export function buildPrice(state: Pick<RailGameState, 'priceDrift'>): number {
  return state.priceDrift ?? 1;
}

/**
 * A sum fixed in the map's own money (a salary, a mansion, a legislature's
 * price) at this year's prices, to three figures. Unchanged at the map's prices.
 */
export function priced(state: Pick<RailGameState, 'priceDrift'>, dollars: number): number {
  const k = state.priceDrift ?? 1;
  if (k === 1 || dollars === 0) return dollars;
  const x = dollars * k;
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(x))) - 2);
  return Math.round(x / step) * step;
}

/** What a legislature's votes cost this year. */
export function legislaturePrice(state: Pick<RailGameState, 'priceDrift'>, base: number): number {
  return priced(state, base);
}
