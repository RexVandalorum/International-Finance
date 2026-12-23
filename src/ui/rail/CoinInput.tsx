import type { ComponentProps } from 'react';
import { fromCoin, inCoin } from '../../sim/rail/money';

type Props = Omit<ComponentProps<'input'>, 'type' | 'value' | 'min' | 'max' | 'onChange'> & {
  /** All in the game's books: the box itself shows and takes coin. */
  value: number;
  min?: number;
  max?: number;
  onSum: (sum: number) => void;
};

/** A box to type a sum of money in, in the coin the game is written in. */
export function CoinInput({ value, min, max, onSum, ...rest }: Props) {
  return (
    <input type="number" {...rest} value={inCoin(value)} min={min === undefined ? undefined : inCoin(min)} max={max === undefined ? undefined : inCoin(max)}
      onChange={(e) => onSum(fromCoin(Number(e.target.value)))} />
  );
}
