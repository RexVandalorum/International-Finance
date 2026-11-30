// The frontispiece: Currier & Ives, "American Railroad Scene: Lightning
// Express Trains Leaving the Junction" (1874), a hand-coloured lithograph in
// the Library of Congress (LC-DIG-pga-00600), in the public domain. It is
// inlined like the portraits, so the single-file build carries it.

import print from '../../assets/title/lightning-express.jpg?inline';

export function TitleArt() {
  return (
    <img
      className="title-art"
      src={print}
      width={873}
      height={504}
      alt="Currier and Ives lithograph of two express trains leaving a junction beside a station, 1874"
    />
  );
}
