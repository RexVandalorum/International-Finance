// Where a state's party lean comes from, for a house with no record. It has a
// file of its own, with no imports, so that states.ts can set it and
// parties.ts read it whichever of the two is loaded first.

let source: (body: string) => number | undefined = () => undefined;

export function setLeanSource(f: (body: string) => number | undefined): void {
  source = f;
}

export const leanSource = (body: string): number | undefined => source(body);
