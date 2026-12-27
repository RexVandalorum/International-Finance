# The Iron Barons — P5B2a, Japan 1881 historical portrait pilot

Status: **approved by the project owner for P5C2 integration**. Five distinct playable Japanese historical barons, scoped to the Japan 1881 campaign. P5C1's 11 approved Trunk Line Wars portraits remain unchanged. No gameplay or save changes.

## Sources and rights

Source: National Diet Library, Japan, *Portraits of Modern Japanese Historical Figures* (https://www.ndl.go.jp/portrait/).
The exhibition's [About page](https://www.ndl.go.jp/portrait/e/about) identifies all exhibition images as public domain, permits commercial reproduction/reuse without an application, and requests source credit; see also [NDL reuse guidance, section 2.2](https://www.ndl.go.jp/en/use/reproduction). This provenance is supplied for the future asset credits. Accessed 2026-12-26. The linked archive item photographs are historical references, not the finished art. The paintings are original AI-generated interpretations; no underlying photographic pixels are included in them. Selected archival files were included privately in the review package for reference only; no archival photographs or master PNGs are added to the game repository. Individual photo dates and photographers were not established from the accessible item pages. Birth years are documented there and the age column uses the P5A inventory's year-of-entry minus birth year convention, not exact birthday ages.

| Stable game ID | Subject | Born | 1881 target age | NDL biography/item | Exact visual reference | Interpretation |
|---|---|---:|---:|---|---|---|
| shibusawa | Shibusawa Eiichi | 1840 | 41 | https://www.ndl.go.jp/portrait/e/datas/104/ | https://www.ndl.go.jp/portrait/img/portrait/0104_5.jpg | Younger undated studio portrait; relatively close apparent age, clean-shaven face and swept hair; period Western suit interpreted. |
| iwasaki | Iwasaki Yataro | 1835 | 46 | https://www.ndl.go.jp/portrait/e/datas/237/index.html | https://www.ndl.go.jp/portrait/img/portrait/0237_1.jpg | Photograph predates death in 1885; exact capture date unknown; strong horseshoe moustache and Meiji traditional clothing preserved. |
| yasuda | Yasuda Zenjiro I | 1838 | 43 | https://www.ndl.go.jp/portrait/e/datas/343?c=0 | https://www.ndl.go.jp/portrait/img/portrait/0343_2.jpg | Older undated photograph; age reduced and beard darkened, traditional dress interpreted; approximate likeness at age 43. Distinct from his successor. |
| fujita | Fujita Denzaburo | 1841 | 40 | https://www.ndl.go.jp/portrait/e/datas/320 | https://www.ndl.go.jp/portrait/img/portrait/0320_1.jpg | Undated photograph; recognizable hairline, beard, face shape; age and dress interpreted. |
| matsumoto | Matsumoto Jutaro | 1844 | 37 | https://www.ndl.go.jp/portrait/e/datas/449 | https://www.ndl.go.jp/portrait/img/portrait/0449_1.jpg | Apparently later-career undated photograph; age reduced; moustache, receding hairline and face shape retained; period Western dress interpreted. |

## Production and QA

- Original image generation using the five selected archival photographs for identity and approved P5B1 Garrett portrait for style only. Hand-painted semi-realistic 2D aesthetic, warm muted browns, simple studio background, Meiji-era formal clothing.
- One 1402×1122 grid produced five portraits. Cropped cells (463×556) to remove edge seams; 600×720 PNG masters are modestly upscaled, not native 600px art. 300×360 WebP quality 89 is intended runtime format. The raw sixth cell is unused.
- All five master and game assets decoded and checked for correct size, identity mapping, individual crop, and no text/watermarks. Review sheets show all five; archive comparisons are separate from runtime artwork. No browser integration testing until approval.
- Known limitation: exact 1881 appearances of these individuals are not independently established. Age, clothing colors, and some grooming are artistic interpretations, not claims that these are dated 1881 photographs.
- Integration: exact scenario + identity match in BaronPortrait; existing caller context, legacy gallery, NPC portraits, original state, and fallback logic are retained. The remaining 25 playable historical portraits are separate art batches.
67c45f8e1ccd37906278e6ae9c2b66b6211cfc590afd051d467b86ac38242454  src/assets/portraits/historical-painted/fujita.webp
6ebd95181eda57a2b771e955e72a9910d395661ae7517f5376c0f7b08c5f2eb4  src/assets/portraits/historical-painted/iwasaki.webp
f123b4217d003120cd9eda87f333cd74e88d3d031acd52da9a43e559075030bf  src/assets/portraits/historical-painted/matsumoto.webp
bec8d22adb1cb0ee637afe37fe088b14283c21f7af6a4faee2a2b80b53900102  src/assets/portraits/historical-painted/shibusawa.webp
fa975c49a02d91814286af963f9f3d7d5c2f6b75560f95ac36586a4c97acd5d2  src/assets/portraits/historical-painted/yasuda.webp
