# Balance bench, first run

Played on main at 291e5fb (after PR #435, December 31, 2026), before any
balance change: the quick tier on every map, plus whole games of the builder
and raider on The Trunk Line Wars and Railroad Fever, seeds 1 and 2. The same
seeds give exactly the same games, so later runs can be compared line by line.

## What stands out

- **Gateway to Chicago is busiest and slowest.** About 50 takeovers and 59 receiverships in its first 20 years, against 24 and none in The Trunk Line Wars. Its worst year averages 2.8 seconds a month close and 230 ms a day, over the step 4 limits of 1.2 s and 150 ms.
- **Railroad Fever is next.** 15 to 24 takeovers and about 55 receiverships in 20 years.
- **Some barons hoard cash.** The richest baron in Iron and Empire holds $70M idle all game. In The Race to the Pacific the richest holds $22M by the 1870s, and in China $22M by the 1920s.
- **A passive player loses money everywhere.** His worth runs down every year, for example from $181k to $5k in 20 years on Gateway to Chicago. Why is not yet measured.
- **The builder gets on in Fever but not in The Trunk Line Wars.** In Fever he grows $82k to $3.3M. In The Trunk Line Wars he ends near where the passive player does.
- **The raider loses most of what he takes.** He held 2 roads at the end in The Trunk Line Wars and lost 4.5. In Fever he lost 8.5.
- **India has no takeovers at all** in 20 years, and the other world maps have few.
- **Famous bank failures often come on their dates, but not always.** Ohio Life in 1857 and Grant & Ward in 1884 fell in both games. Overend in 1866 fell in 1 of 2 Trunk Line games, and Jay Cooke in 1873 in 1 of 2 Pacific and Reconstruction games.
- **One crash was found and fixed.** A rival's bridge repair on Western Russia in 1886 stopped the game, and the same PR fixes it.

38 games on 15 maps, seeds 1, 2, styles passive, builder, raider. 0 games stopped on an error.

Rival, bank, economy and politics figures come from the passive games, where the player does nothing. Each figure is the median of the games unless it says otherwise, and a range shows the least and most.

## At a glance

| Map | Games | Years | Takeovers a game | Leases | Receiverships | Banks shut | Barons ruined | Idle cash, richest baron at end | Minutes a game |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| The Trunk Line Wars | 2 | 1865–1880 | 24 (21–27) | 2.5 | 0 | 4 | 0 | $5.2M | 3.6 |
| The New York Central | 2 | 1853–1869 | 16 (13–19) | 1 | 0 | 3 | 0 | $4.4M | 1 |
| Railroad Fever | 2 | 1840–1860 | 19.5 (15–24) | 1 | 55.5 | 2.5 | 0 | $6.0M | 4.1 |
| Gateway to Chicago | 2 | 1847–1867 | 50 (47–53) | 16 | 59 | 2 | 0 | $8.3M | 16.3 |
| The Race to the Pacific | 2 | 1864–1880 | 18.5 (18–19) | 1.5 | 10 | 2 | 0 | $22.1M | 1.7 |
| Reconstruction | 2 | 1865–1885 | 32 (31–33) | 2.5 | 25.5 | 3 | 0 | $11.0M | 3.7 |
| The Railway Mania | 2 | 1844–1848 | 8.5 (8–9) | 3.5 | 0 | 2 | 0 | $391k | 0.4 |
| The Railway Interest | 2 | 1848–1868 | 57.5 (55–60) | 11 | 1.5 | 5 | 0 | $3.1M | 7.8 |
| Iron and Empire | 2 | 1844–1864 | 9 (9–9) | 1.5 | 1 | 3 | 0 | $70.0M | 7.9 |
| Rails of the Rising Sun | 2 | 1881–1901 | 7 (6–8) | 0.5 | 1.5 | 0.5 | 0 | $6.0M | 2.4 |
| Europe | 2 | 1870–1890 | 12 (9–15) | 2 | 5 | 3.5 | 0 | $10.6M | 3.3 |
| Western Russia | 2 | 1870–1890 | 7.5 (6–9) | 2.5 | 0 | 3.5 | 0.5 | $1.2M | 1.8 |
| India | 2 | 1880–1900 | 0 (0–0) | 0 | 0.5 | 3 | 0.5 | $3.4M | 1.5 |
| China | 2 | 1905–1925 | 4.5 (4–5) | 1 | 0 | 5 | 0 | $21.8M | 1.4 |
| South America | 2 | 1890–1910 | 6.5 (4–9) | 1 | 2 | 4 | 0 | $569k | 1.5 |

## Rivals

### Takeovers by decade

**The Trunk Line Wars**: 1860s 7, 1870s 17.
Most takeovers a game: Thomas A. Scott 6, John W. Garrett 4, J. Edgar Thomson 3.5, William H. Vanderbilt 3.5, Cornelius Vanderbilt 3.

**The New York Central**: 1850s 7.5, 1860s 8.5.
Most takeovers a game: Cornelius Vanderbilt 4, Dean Richmond 3.5, Russell Sage 2.5, Daniel Drew 2.5, Jay Gould 1.5.

**Railroad Fever**: 1840s 6.5, 1850s 13.
Most takeovers a game: Elisha C. Litchfield 3.5, J. Edgar Thomson 3.5, John Brough 3.5, John Murray Forbes 3, James F. D. Lanier 2.

**Gateway to Chicago**: 1840s 4, 1850s 31, 1860s 15.
Most takeovers a game: J. Edgar Thomson 10, John W. Garrett 7.5, Daniel Drew 6.5, William B. Ogden 5.5, John Brough 5.

**The Race to the Pacific**: 1860s 10.5, 1870s 8.
Most takeovers a game: Jay Gould 2.5, James F. Joy 2, Collis P. Huntington 2, Samuel C. Pomeroy 2, Jay Cooke 2.

**Reconstruction**: 1860s 9, 1870s 17, 1880s 6.
Most takeovers a game: William Mahone 5.5, Thomas A. Scott 4.5, The Security Company 4, The Richmond Terminal 3.5, Collis P. Huntington 2.5.

**The Railway Mania**: 1840s 8.5.
Most takeovers a game: George Hudson 4, John Moss 2, Charles Russell 1.5, George Carr Glyn 1.

**The Railway Interest**: 1840s 5.5, 1850s 39, 1860s 13.
Most takeovers a game: Sir Daniel Gooch 7, Sir Richard Moon 6.5, Richard Hodgson 6, George Leeman 5, John Ellis 3.5.

**Iron and Empire**: 1840s 3.5, 1850s 5, 1860s 0.5.
Most takeovers a game: August Borsig 2.5, David Hansemann 2.5, Gustav Mevissen 2, Alfred Krupp 1, Gerson Bleichröder 1.

**Rails of the Rising Sun**: 1880s 2.5, 1890s 4.5, 1900s 0.
Most takeovers a game: Iwasaki Yanosuke 3, Yasuda Zenjiro 1, Amamiya Keijiro 1, Nezu Kaichiro 1, Imamura Seinosuke 0.5.

**Europe**: 1870s 5.5, 1880s 6.5.
Most takeovers a game: Pietro Bastogi 3, Eugène Péreire 3, Paulin Talabot 2, Isaac Péreire 1, Maurice de Hirsch 1.

**Western Russia**: 1870s 5, 1880s 2.5.
Most takeovers a game: Jan Bloch 3, Samuel Polyakov 2, Leopold Kronenberg 1, Savva Mamontov 1, Pavel von Derviz 0.5.

**India**: 1880s 0, 1890s 0.

**China**: 1900s 4, 1910s 0.5, 1920s 0.
Most takeovers a game: Goto Shinpei 2, Liang Shih-yi 1.5, Sheng Hsuan-huai 1.

**South America**: 1890s 2.5, 1900s 4.
Most takeovers a game: Michael P. Grace 2, Percival Farquhar 2, Ernesto Tornquist 1, Juan Clark 1, Francisco de Paula Mayrink 0.5.

### Barons' idle cash

The cash the richest baron holds and the median baron holds, at the end of each decade, against what the richest is worth in all.

| Map | Decade | Most idle cash | Median baron | Richest baron's worth in cash |
| --- | --- | --- | --- | --- |
| The Trunk Line Wars | 1860s | $2.0M | $566k | 2% |
| The Trunk Line Wars | 1870s | $5.2M | $690k | 2% |
| The New York Central | 1850s | $4.4M | $794k | 10% |
| The New York Central | 1860s | $4.4M | $546k | 6% |
| Railroad Fever | 1840s | $6.0M | $187k | 100% |
| Railroad Fever | 1850s | $6.0M | $634k | 15% |
| Gateway to Chicago | 1840s | $6.0M | $472k | 100% |
| Gateway to Chicago | 1850s | $6.0M | $590k | 9% |
| Gateway to Chicago | 1860s | $8.3M | $1.9M | 12% |
| The Race to the Pacific | 1860s | $5.0M | $833k | 14% |
| The Race to the Pacific | 1870s | $22.1M | $3.9M | 15% |
| Reconstruction | 1860s | $10.0M | $600k | 100% |
| Reconstruction | 1870s | $10.0M | $600k | 5% |
| Reconstruction | 1880s | $11.0M | $460k | 18% |
| The Railway Mania | 1840s | $391k | $187k | 8% |
| The Railway Interest | 1840s | $1.6M | $320k | 8% |
| The Railway Interest | 1850s | $2.8M | $400k | 13% |
| The Railway Interest | 1860s | $3.1M | $402k | 8% |
| Iron and Empire | 1840s | $70.0M | $900k | 100% |
| Iron and Empire | 1850s | $70.0M | $2.3M | 100% |
| Iron and Empire | 1860s | $70.0M | $7.3M | 100% |
| Rails of the Rising Sun | 1880s | $6.0M | $226k | 100% |
| Rails of the Rising Sun | 1890s | $6.0M | $260k | 12% |
| Rails of the Rising Sun | 1900s | $6.0M | $317k | 14% |
| Europe | 1870s | $7.1M | $1.4M | 9% |
| Europe | 1880s | $10.6M | $1.1M | 5% |
| Western Russia | 1870s | $2.4M | $592k | 5% |
| Western Russia | 1880s | $1.2M | $458k | 5% |
| India | 1880s | $1.3M | $357k | 8% |
| India | 1890s | $3.4M | $315k | 12% |
| China | 1900s | $3.7M | $604k | 12% |
| China | 1910s | $6.5M | $297k | 7% |
| China | 1920s | $21.8M | $659k | 13% |
| South America | 1890s | $1.8M | $299k | 13% |
| South America | 1900s | $569k | $289k | 5% |

## Banks and panics

Every banking house that shut in at least one game, how often, and the median year.

| Map | House | Games it shut | Year |
| --- | --- | --- | --- |
| The Trunk Line Wars | Overend, Gurney & Co. | 1 of 2 | 1866 |
| The Trunk Line Wars | Lockwood & Co. | 1 of 2 | 1869 |
| The Trunk Line Wars | Fisk & Hatch | 2 of 2 | 1873 |
| The Trunk Line Wars | Jay Cooke & Co. | 2 of 2 | 1873 |
| The Trunk Line Wars | Henry Clews & Co. | 2 of 2 | 1873 |
| The New York Central | Ohio Life Insurance & Trust Co. | 2 of 2 | 1857 |
| The New York Central | George Peabody & Co. | 2 of 2 | 1857 |
| The New York Central | Jacob Little & Co. | 2 of 2 | 1860.5 |
| Railroad Fever | Prime, Ward & King | 1 of 2 | 1847 |
| Railroad Fever | S. A. Fletcher & Co. | 1 of 2 | 1848 |
| Railroad Fever | State Stock Bank of Indiana | 2 of 2 | 1854 |
| Railroad Fever | Ohio Life Insurance & Trust Co. | 1 of 2 | 1857 |
| Gateway to Chicago | Prime, Ward & King | 2 of 2 | 1847.5 |
| Gateway to Chicago | State Stock Bank of Indiana | 2 of 2 | 1857.5 |
| The Race to the Pacific | Overend, Gurney & Co. | 2 of 2 | 1866 |
| The Race to the Pacific | Jay Cooke & Co. | 1 of 2 | 1873 |
| The Race to the Pacific | Henry Clews & Co. | 1 of 2 | 1875 |
| Reconstruction | Jay Cooke & Co. | 1 of 2 | 1873 |
| Reconstruction | Fisk & Hatch | 1 of 2 | 1876 |
| Reconstruction | Henry Clews & Co. | 1 of 2 | 1881 |
| Reconstruction | Marine National Bank | 1 of 2 | 1884 |
| Reconstruction | Grant & Ward | 2 of 2 | 1884 |
| The Railway Mania | Royal Bank of Liverpool | 2 of 2 | 1847 |
| The Railway Mania | Hobbs & Rennard | 2 of 2 | 1847 |
| The Railway Interest | Hobbs & Rennard | 2 of 2 | 1848 |
| The Railway Interest | Royal Bank of Liverpool | 1 of 2 | 1848 |
| The Railway Interest | Liverpool Borough Bank | 2 of 2 | 1857 |
| The Railway Interest | Western Bank of Scotland | 2 of 2 | 1857 |
| The Railway Interest | London and Westminster Bank | 1 of 2 | 1866 |
| The Railway Interest | Overend, Gurney & Co. | 2 of 2 | 1866 |
| Iron and Empire | A. Schaaffhausen | 2 of 2 | 1848 |
| Iron and Empire | S. von Haber & Sons | 2 of 2 | 1848 |
| Iron and Empire | Ullberg & Cramer | 2 of 2 | 1856.5 |
| Rails of the Rising Sun | Hundred and Thirtieth National Bank | 1 of 2 | 1897 |
| Europe | Baring Brothers & Co. | 1 of 2 | 1875 |
| Europe | Comptoir d'Escompte de Paris | 1 of 2 | 1877 |
| Europe | Allgemeine Baubank | 1 of 2 | 1877 |
| Europe | I. Camondo & Co. | 2 of 2 | 1880 |
| Europe | Moreau | 2 of 2 | 1881 |
| Western Russia | Kokorin | 1 of 2 | 1870 |
| Western Russia | J. E. Günzburg | 1 of 2 | 1873 |
| Western Russia | Zaks & Co. | 2 of 2 | 1873 |
| Western Russia | Bank Handlowy | 1 of 2 | 1875 |
| Western Russia | Moscow Commercial Loan Bank | 2 of 2 | 1876 |
| India | Forbes & Co. | 2 of 2 | 1885 |
| India | Arbuthnot & Co. | 2 of 2 | 1889 |
| India | Premchand Roychand | 2 of 2 | 1894.5 |
| China | Yuan Feng Jun | 1 of 2 | 1907 |
| China | Benjamin & Potts | 2 of 2 | 1908.5 |
| China | Bank of Communications | 2 of 2 | 1910 |
| China | Cheng Yuan | 1 of 2 | 1910 |
| China | Wang Ting-sun | 2 of 2 | 1911 |
| South America | Banco Nacional | 1 of 2 | 1890 |
| South America | C. de Murrieta & Co. | 1 of 2 | 1890 |
| South America | Bunge & Born | 2 of 2 | 1892.5 |
| South America | Banco da República | 1 of 2 | 1896 |
| South America | Baring Brothers & Co. | 2 of 2 | 1897 |
| South America | Banco de la Provincia de Buenos Aires | 1 of 2 | 1899 |

### Barons ruined

| Map | Baron | Games ruined | Year |
| --- | --- | --- | --- |
| Western Russia | Leopold Kronenberg | 1 of 2 | 1875 |
| India | Dinshaw Petit | 1 of 2 | 1894 |

## The stand-in players

Net worth after 10, 20 and 30 years and at the end, for each way of playing. Passive holds cash, builder founds and extends one road, raider buys control of the biggest road he can afford.

| Map | Style | Games | First year | 10 years | 20 years | 30 years | End | Roads held at end | Roads lost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| The Trunk Line Wars | passive | 2 | $1.0M | $941k |  |  | $890k | 0 | 0 |
| The Trunk Line Wars | builder | 2 | $929k | $761k |  |  | $855k | 1 | 0 |
| The Trunk Line Wars | raider | 2 | $1.0M | $1.2M |  |  | $901k | 2 | 4.5 |
| The New York Central | passive | 2 | $234k | $143k |  |  | $53k | 0 | 0 |
| Railroad Fever | passive | 2 | $96k | $53k | $10k |  | $10k | 0 | 0 |
| Railroad Fever | builder | 2 | $82k | $946k | $2.2M |  | $3.3M | 0 | 1 |
| Railroad Fever | raider | 2 | $194k | $461k | $1.7M |  | $439k | 0.5 | 8.5 |
| Gateway to Chicago | passive | 2 | $181k | $87k | $5k |  | $5k | 0 | 0 |
| The Race to the Pacific | passive | 2 | $530k | $437k |  |  | $376k | 0 | 0 |
| Reconstruction | passive | 2 | $333k | $240k | $154k |  | $154k | 0 | 0 |
| The Railway Mania | passive | 2 | $258k |  |  |  | $246k | 0 | 0 |
| The Railway Interest | passive | 2 | $257k | $233k | $205k |  | $205k | 0 | 0 |
| Iron and Empire | passive | 2 | $217k | $177k | $126k |  | $126k | 0 | 0 |
| Rails of the Rising Sun | passive | 2 | $263k | $243k | $221k |  | $221k | 0 | 0 |
| Europe | passive | 2 | $1.0M | $936k | $842k |  | $842k | 0 | 0 |
| Western Russia | passive | 2 | $1.0M | $936k | $842k |  | $842k | 0 | 0 |
| India | passive | 2 | $1.0M | $936k | $842k |  | $842k | 0 | 0 |
| China | passive | 2 | $1.0M | $929k | $797k |  | $797k | 0 | 0 |
| South America | passive | 2 | $1.0M | $942k | $836k |  | $836k | 0 | 0 |

## Roads and the economy

Roads in receivership, roads paying a dividend, the average dividend yield and rate level against the standard tariff, and the average regional price of grain, coal and iron as the game quotes them, at the end of each decade.

| Map | Decade | Roads | In receivership | Paying | Yield | Rates | Grain | Coal | Iron |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| The Trunk Line Wars | 1860s | 43.5 | 0 | 36.5 | 7% | 0.82 | 21.17 | 6.55 | 31.69 |
| The Trunk Line Wars | 1870s | 38 | 0 | 37.5 | 6% | 0.61 | 21.21 | 5.38 | 28.16 |
| The New York Central | 1850s | 17 | 0 | 16 | 7% | 0.92 | 17.17 | 5.83 | 30.59 |
| The New York Central | 1860s | 13 | 0 | 13 | 7% | 1.07 | 21.76 | 6.19 | 40.80 |
| Railroad Fever | 1840s | 26 | 3.5 | 9 | 8% | 0.89 | 10.74 | 3.65 | 25.70 |
| Railroad Fever | 1850s | 29.5 | 0.5 | 21.5 | 8% | 0.80 | 10.60 | 3.71 | 24.47 |
| Gateway to Chicago | 1840s | 41 | 5 | 12.5 | 8% | 0.96 | 10.75 | 3.94 | 35.45 |
| Gateway to Chicago | 1850s | 66 | 1.5 | 56.5 | 8% | 0.86 | 9.08 | 4.68 | 23.92 |
| Gateway to Chicago | 1860s | 62.5 | 0 | 55.5 | 7% | 0.80 | 11.91 | 3.77 | 24.71 |
| The Race to the Pacific | 1860s | 18 | 0 | 8.5 | 7% | 0.80 | 14.21 | 3.99 | 42.33 |
| The Race to the Pacific | 1870s | 16 | 0 | 13 | 6% | 0.57 | 10.82 | 3.58 | 30.87 |
| Reconstruction | 1860s | 52 | 0 | 33.5 | 7% | 0.82 | 12.21 | 5.53 | 30.43 |
| Reconstruction | 1870s | 45.5 | 0 | 41.5 | 7% | 0.65 | 8.75 | 4.41 | 22.57 |
| Reconstruction | 1880s | 41 | 2.5 | 35 | 7% | 0.57 | 8.37 | 3.65 | 16.62 |
| The Railway Mania | 1840s | 28 | 0 | 26.5 | 8% | 0.99 | 14.85 | 4.78 | 28.57 |
| The Railway Interest | 1840s | 54 | 0 | 37.5 | 8% | 0.90 | 13.97 | 4.99 | 31.06 |
| The Railway Interest | 1850s | 52 | 0 | 45 | 7% | 0.91 | 16.18 | 5.40 | 33.08 |
| The Railway Interest | 1860s | 34.5 | 0 | 30 | 8% | 0.85 | 16.06 | 4.85 | 29.62 |
| Iron and Empire | 1840s | 30.5 | 0 | 26.5 | 5% | 0.93 | 14.91 | 6.37 | 37.81 |
| Iron and Empire | 1850s | 28 | 0 | 26 | 7% | 0.93 | 16.04 | 6.56 | 34.99 |
| Iron and Empire | 1860s | 27.5 | 0 | 27 | 6% | 0.90 | 16.41 | 6.61 | 35.16 |
| Rails of the Rising Sun | 1880s | 17 | 0.5 | 10 | 4% | 0.79 | 14.57 | 5.37 | 34.81 |
| Rails of the Rising Sun | 1890s | 33.5 | 0 | 24 | 6% | 0.91 | 16.90 | 6.63 | 38.14 |
| Rails of the Rising Sun | 1900s | 32.5 | 0 | 26.5 | 6% | 0.88 | 16.92 | 6.77 | 37.78 |
| Europe | 1870s | 28.5 | 0 | 27.5 | 7% | 0.75 | 13.63 | 6.76 | 31.11 |
| Europe | 1880s | 21.5 | 0 | 21 | 7% | 0.63 | 13.39 | 6.63 | 31.30 |
| Western Russia | 1870s | 18.5 | 0 | 16.5 | 7% | 0.75 | 13.85 | 5.23 | 33.53 |
| Western Russia | 1880s | 12.5 | 0 | 10.5 | 8% | 0.63 | 13.65 | 5.19 | 34.02 |
| India | 1880s | 15 | 0 | 14 | 6% | 0.79 | 18.98 | 5.46 | 37.53 |
| India | 1890s | 14 | 0 | 13 | 7% | 0.73 | 15.39 | 4.99 | 40.76 |
| China | 1900s | 12.5 | 0 | 12 | 6% | 1.00 | 19.61 | 5.86 | 43.79 |
| China | 1910s | 11 | 0 | 10.5 | 6% | 1.36 | 27.34 | 8.99 | 65.92 |
| China | 1920s | 12 | 0 | 11 | 6% | 1.07 | 23.28 | 7.61 | 53.68 |
| South America | 1890s | 25 | 0 | 19.5 | 6% | 0.88 | 20.06 | 4.65 | 43.65 |
| South America | 1900s | 25 | 0 | 20 | 6% | 0.90 | 21.41 | 5.33 | 45.95 |

## Politics

Political news a year, state railroad laws in force, laws aimed at one road, antitrust suits, and the average backlash against the player, at the end of each decade. Most bills come up only where the player runs track, so the passive games show the floor.

| Map | Decade | Political news a year | State laws | Road laws | Trust suits | Backlash |
| --- | --- | --- | --- | --- | --- | --- |
| The Trunk Line Wars | 1860s | 4.3 | 0 | 0 | 0 | 0.00 |
| The Trunk Line Wars | 1870s | 5.6 | 0 | 0 | 0.5 | 0.00 |
| The New York Central | 1850s | 1.2 | 0 | 0 | 0 | 0.00 |
| The New York Central | 1860s | 2.8 | 0 | 0 | 0 | 0.00 |
| Railroad Fever | 1840s | 2.8 | 0 | 0 | 0 | 0.00 |
| Railroad Fever | 1850s | 1.8 | 0 | 0 | 0 | 0.00 |
| Gateway to Chicago | 1840s | 3.2 | 0 | 0 | 0 | 0.00 |
| Gateway to Chicago | 1850s | 3.5 | 0 | 0 | 0 | 0.00 |
| Gateway to Chicago | 1860s | 2.9 | 0 | 0 | 0 | 0.00 |
| The Race to the Pacific | 1860s | 8.2 | 0 | 0 | 0 | 0.00 |
| The Race to the Pacific | 1870s | 6.2 | 0 | 0 | 0 | 0.00 |
| Reconstruction | 1860s | 4.2 | 0 | 0 | 0 | 0.00 |
| Reconstruction | 1870s | 6.8 | 0 | 0 | 0 | 0.00 |
| Reconstruction | 1880s | 4.2 | 0 | 0 | 0 | 0.00 |
| The Railway Mania | 1840s | 4.4 | 0 | 0 | 0 | 0.00 |
| The Railway Interest | 1840s | 2.3 | 0 | 0 | 0 | 0.00 |
| The Railway Interest | 1850s | 0.9 | 0 | 0 | 0 | 0.00 |
| The Railway Interest | 1860s | 0.6 | 0 | 0 | 0 | 0.00 |
| Iron and Empire | 1840s | 3.9 | 0 | 0 | 0 | 0.00 |
| Iron and Empire | 1850s | 3.7 | 0 | 0 | 0 | 0.00 |
| Iron and Empire | 1860s | 3 | 0 | 0 | 0 | 0.00 |
| Rails of the Rising Sun | 1880s | 2.4 | 0 | 0 | 0 | 0.00 |
| Rails of the Rising Sun | 1890s | 2.9 | 0 | 0 | 0 | 0.00 |
| Rails of the Rising Sun | 1900s | 3.5 | 0 | 0 | 0 | 0.00 |
| Europe | 1870s | 3.8 | 0 | 0 | 0 | 0.00 |
| Europe | 1880s | 3.5 | 0 | 0 | 0 | 0.00 |
| Western Russia | 1870s | 4.5 | 0 | 0 | 0 | 0.00 |
| Western Russia | 1880s | 3.5 | 0 | 0 | 0 | 0.00 |
| India | 1880s | 3.4 | 0 | 0 | 0 | 0.00 |
| India | 1890s | 2 | 0 | 0 | 0 | 0.00 |
| China | 1900s | 5.8 | 0 | 0 | 0 | 0.00 |
| China | 1910s | 3.3 | 0 | 0 | 0 | 0.00 |
| China | 1920s | 3.7 | 0 | 0 | 0.5 | 0.00 |
| South America | 1890s | 4.2 | 0 | 0 | 0 | 0.00 |
| South America | 1900s | 2.9 | 0 | 0 | 0.5 | 0.00 |

## Speed and size

The slowest year of each map: average month close, average ordinary day, and the save and memory at the end. Step 4 limits are 1,200 ms a close, 150 ms a day and a 4 MB save.

| Map | Slowest close (ms) | Slowest day (ms) | Save at end (KB) | Memory at end (MB) | Minutes a game |
| --- | --- | --- | --- | --- | --- |
| The Trunk Line Wars | 644 | 46 | 1282 | 1343 | 4.4 |
| The New York Central | 170 | 10.5 | 545 | 631 | 1.1 |
| Railroad Fever | 351 | 37.3 | 1097 | 638 | 5 |
| Gateway to Chicago | 2600 | 230.4 | 2002 | 765 | 18 |
| The Race to the Pacific | 179 | 19.5 | 708 | 628 | 1.8 |
| Reconstruction | 492 | 33.7 | 1151 | 1030 | 3.8 |
| The Railway Mania | 157 | 11.3 | 541 | 395 | 0.5 |
| The Railway Interest | 1099 | 77.9 | 1212 | 635 | 8 |
| Iron and Empire | 1719 | 79.2 | 1252 | 1445 | 7.9 |
| Rails of the Rising Sun | 381 | 41.2 | 897 | 418 | 2.6 |
| Europe | 442 | 24.5 | 968 | 300 | 3.4 |
| Western Russia | 161 | 14.6 | 661 | 538 | 1.8 |
| India | 141 | 12.5 | 554 | 417 | 1.6 |
| China | 115 | 13.2 | 678 | 467 | 1.4 |
| South America | 108 | 15.3 | 974 | 430 | 1.7 |

