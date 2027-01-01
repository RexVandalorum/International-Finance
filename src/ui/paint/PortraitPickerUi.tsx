import type { CatalogGender } from '../../sim/rail/portraitCatalog';

/** Presentation only: keep stored option IDs and original catalog metadata intact. */
export const portraitTitle = (text: string) =>
  text.replace(/(^|[\s/(-])([a-z])/g, (_all, prefix: string, letter: string) => prefix + letter.toUpperCase());

export function GenderIcons({ value, onChange }: { value: CatalogGender; onChange: (value: CatalogGender) => void }) {
  return <div className="portrait-gender-icons" role="group" aria-label="Gender">
    {([['male', 'Male', '♂'], ['female', 'Female', '♀']] as const).map(([id, label, symbol]) =>
      <button key={id} type="button" className="secondary portrait-gender-icon" aria-label={label} aria-pressed={value === id}
        title={label} data-tip={label} onClick={() => { if (value !== id) onChange(id); }}>
        <span aria-hidden="true">{symbol}</span>
      </button>)}
  </div>;
}
