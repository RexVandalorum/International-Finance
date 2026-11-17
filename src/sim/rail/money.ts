// The money a scenario counts in. Every sum in the game is in the scenario's
// own currency; this only sets the sign it is written with. It is set when a
// scenario is looked up, so whatever game is in hand writes its own money.

let sign = '$';

export function setCurrency(s: string | undefined): void {
  sign = s ?? '$';
}

/** The sign money is written with in the game in hand: $ or £. */
export function cur(): string {
  return sign;
}
