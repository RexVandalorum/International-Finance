# The Iron Barons — P5C13 secondary campaign portraits

**Owner approved on December 29, 2026; seven WebPs and presentation-only mappings proposed in P5C13.** Baseline: merged PR #409 (`274467d224c05b0546e04c20e196f75cb3e03ecf`), P5A inventory. All assets are age adaptations of the existing owner-approved historical paintings fetched from that baseline, not new historical scans. Ages use year of entry minus birth year (including late-arriving rivals, not just campaign start). No new archival images were used or distributed. A target age is an artistic approximation, not a claim that a sitter looked exactly this way in that year.

## Scope

- 23 missing campaign-specific appearances; proposed reuse of 12 existing assets; 11 appearances covered by seven new age variants.
- Reuse guideline: within seven years of the approved design age, subject to visual review. Exception: John W. Garrett at 38 needs a younger painting because the original age-45 depiction has white sideburns and appears older than its design target.
- Thomson's variant intentionally serves ages 39 and 44, with an approximate design age of 42. Drew and Forbes each share their respective younger versions across two nearby entry years.
- Each primary portrait remains unchanged. The American John M. Forbes and British James S. Forbes remain distinct art identities; no ID or saved-game changes.
- After integration, the original P5A inventory is projected to have dedicated portraits for 159/159 campaign appearances, across 124 named historical identities. Existing expressly speculative sitter-specific portraits remain documented as such. No claim that all 124 portraits are authenticated likenesses.

## New candidate source lineage

All parent assets are from `src/assets/portraits/historical-painted/<id>.webp` at the baseline above. Original provenance is inherited, not newly cleared.

| Candidate key | Entry target and original design | Original lineage and limitations |
|---|---|---|
| drew-1853 | New York Central 1853 age 56; Gateway 1854 age 57; original Trunk age 68 | [P5C1 provenance](https://github.com/RexVandalorum/International-Finance/pull/355): existing repo Drew JPEG, original attribution/date uncertain; Smithsonian NPG S/NPG.78.40 (W.R. Howell c.1875, CC0) is supporting record, not the same scan. Younger face inferred. |
| forbes-1847 | Indiana 1846 age 33; Gateway 1847 age 34; original Trunk age 52 | P5C1: existing repo American Forbes JPEG; scan origin not established; Seth Wells Cheney c.1851 portrait published 1911, PD-US, supporting lead. Younger face inferred; may appear older than 34. Never use for James Staats Forbes. |
| richmond-1853 | New York Central 1853 age 49; original Trunk age 61 | P5C1: Contemporary American Biography (1895) Atlantic Publishing and Engraving Company historical portrait, posthumous publication; younger face inferred. |
| thomson-1850 | Gateway 1847 age 39; Indiana 1852 age 44; original Trunk age 57 | P5C1: Smithsonian NPG NPG.81.M1499, Mathew Brady studio c.1860–70, CC0. Younger face, hair and sideburns inferred. |
| vanderbilt-1857 | New York Central 1857 age 63; original Trunk age 71 | P5C1: existing repo Vanderbilt JPEG; attribution/date uncertain; LOC 2004664073 daguerreotype 1844–60 supporting independent record. Subtle younger hair and face. |
| guthrie-1840 | Indiana 1840 age 48; original South age 73 | [P5C6 provenance](https://github.com/RexVandalorum/International-Finance/pull/387): Mathew Brady c.1860–65 NARA 525449 public domain. Largest age extrapolation (25 years); new variant may still appear older than 48. |
| garrett-1858 | Gateway and Indiana 1858 age 38; original Trunk age 45 | P5C1: National Park Service biography, historical portrait credited to LOC, exact date/item number not established. Younger darker side-whiskers and hair inferred. |

## Approved campaign mappings

Only the following secondary mappings are added. All original portraits and their entry campaign assignments are retained. A distinct campaign key is used for each age variant; simulation IDs and save formats are unchanged.

| Campaign | Sitter | Entry year / age | Art key | Disposition |
| --- | --- | --- | --- | --- |
| gateway-1847 | Daniel Drew | 1854 / 57 | `drew-1853` | New age variant |
| gateway-1847 | John Murray Forbes | 1847 / 34 | `forbes-1847` | New age variant |
| gateway-1847 | John W. Garrett | 1858 / 38 | `garrett-1858` | New age variant |
| gateway-1847 | Jay Gould | 1867 / 31 | `gould` | Reuse |
| gateway-1847 | J. Edgar Thomson | 1847 / 39 | `thomson-1850` | New age variant |
| gateway-1847 | Cornelius Vanderbilt | 1867 / 73 | `vanderbilt` | Reuse |
| indiana-1840 | John Murray Forbes | 1846 / 33 | `forbes-1847` | New age variant |
| indiana-1840 | John W. Garrett | 1858 / 38 | `garrett-1858` | New age variant |
| indiana-1840 | James Guthrie | 1840 / 48 | `guthrie-1840` | New age variant |
| indiana-1840 | J. Edgar Thomson | 1852 / 44 | `thomson-1850` | New age variant |
| indiana-1840 | Cornelius Vanderbilt | 1867 / 73 | `vanderbilt` | Reuse |
| ny-central-1853 | Daniel Drew | 1853 / 56 | `drew-1853` | New age variant |
| ny-central-1853 | Jay Gould | 1867 / 31 | `gould` | Reuse |
| ny-central-1853 | Dean Richmond | 1853 / 49 | `richmond-1853` | New age variant |
| ny-central-1853 | Cornelius Vanderbilt | 1857 / 63 | `vanderbilt-1857` | New age variant |
| pacific-race-1864 | John Murray Forbes | 1864 / 51 | `forbes` | Reuse |
| pacific-race-1864 | Jay Gould | 1873 / 37 | `gould` | Reuse |
| railway-interest-1848 | George Hudson | 1848 / 48 | `hudson` | Reuse |
| railway-interest-1848 | Joseph Pease | 1848 / 49 | `pease` | Reuse |
| railway-interest-1848 | Samuel Morton Peto | 1848 / 39 | `peto` | Reuse |
| south-1865 | Collis P. Huntington | 1869 / 48 | `huntington` | Reuse |
| south-1865 | Thomas A. Scott | 1871 / 48 | `scott` | Reuse |
| south-1865 | J. Edgar Thomson | 1871 / 63 | `thomson` | Reuse |

## Asset verification

Seven distinct opaque 300×360 WebPs, checked against the private approval package and SHA-256 manifest. The original paintings, private review sheet and masters are not duplicated in the game tree. The owner approved the seven age variants and reuse plan; no independent legal certification is asserted, and the inherited source gaps and age approximations above are retained.

| Filename | SHA-256 |
| --- | --- |
| `drew-1853.webp` | `b9a8f98f2e669be2ba686b430f19aa0695ecf82cbb52b54c719992d36e732eee` |
| `forbes-1847.webp` | `c927e90c52dbaa1e17f165ee0416df7173e7b0a5183324bd7e1ccc56ca908746` |
| `garrett-1858.webp` | `8d568a898c91998ced706fbe4d910c975482447f0c3e49146bec33573a11c0f5` |
| `guthrie-1840.webp` | `c325295dcf960e5c0ed6af7e80374a449feb7dec36fbbff47edec9ce3b2f573e` |
| `richmond-1853.webp` | `c4cdd96cd8aa5aedb3be3ab4bbb878441495950d34208aa1b70129014dbfcf5f` |
| `thomson-1850.webp` | `96dd92a1c2b2ad645a70ffd6ed1101ef758941f7a7e31f6991b482df3ce6f03e` |
| `vanderbilt-1857.webp` | `c1dc6effdd174bf137a641fd6e1520f1898c0d1670e08e60f84b7f305634f71c` |

Regression tests verify all 23 specific mappings, all 159 named campaign appearances and 133 distinct assets, campaign isolation, both Forbes identities, and compact, mounted and historical player rendering. No simulation, save or gameplay changes are included. CI remains the runtime verification gate.
