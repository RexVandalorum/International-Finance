// The post towns, market villages and little ports of Japan that lie along the
// lines of history: the Tokaido and Nakasendo, the road to the north, the Inland
// Sea, Kyushu's coal country and the new settlements of Hokkaido. Shown when
// zoomed well in, and track is drawn through those on its way. Places that are
// stations of the scenario are left out when the map is set. Names are as they
// were written in the 1880s and 1890s; where two places share a name, one
// carries its province (Iyo Saijo, Yamato-Koriyama).

type Pt = [number, number];

const v = (name: string, lon: number, lat: number) => ({ name, at: [lon, lat] as Pt });

export const JAPANESE_VILLAGES: { name: string; at: Pt }[] = [
  // Hokkaido
  v('Matsumae', 140.11, 41.44), v('Kikonai', 140.44, 41.69), v('Esashi', 140.14, 41.87), v('Mori', 140.58, 42.11),
  v('Kuromatsunai', 140.31, 42.67), v('Iwanai', 140.52, 42.97), v('Yoichi', 140.78, 43.18), v('Zenibako', 141.17, 43.13),
  v('Ebetsu', 141.54, 43.1), v('Chitose', 141.65, 42.82), v('Tomakomai', 141.6, 42.65), v('Shiraoi', 141.35, 42.56),
  v('Noboribetsu', 141.1, 42.46), v('Date', 140.86, 42.48), v('Mukawa', 141.93, 42.58), v('Shizunai', 142.37, 42.35),
  v('Urakawa', 142.77, 42.18), v('Bibai', 141.85, 43.33), v('Sunagawa', 141.9, 43.49), v('Takikawa', 141.91, 43.56),
  v('Fukagawa', 142.05, 43.72), v('Furano', 142.38, 43.34), v('Shibetsu', 142.4, 44.18), v('Nayoro', 142.46, 44.36),
  v('Mashike', 141.53, 43.84), v('Monbetsu', 143.35, 44.34), v('Engaru', 143.51, 44.04), v('Nokkeushi', 143.9, 43.8),
  v('Akkeshi', 144.84, 43.06), v('Shibecha', 144.6, 43.3),
  // The northeast
  v('Goshogawara', 140.44, 40.8), v('Kuroishi', 140.6, 40.64), v('Noheji', 141.13, 40.86), v('Shichinohe', 141.15, 40.7),
  v('Sanbongi', 141.21, 40.61), v('Misawa', 141.37, 40.68), v('Sannohe', 141.26, 40.38), v('Ichinohe', 141.3, 40.21),
  v('Numakunai', 141.22, 39.95), v('Hanamaki', 141.11, 39.39), v('Kurosawajiri', 141.11, 39.29), v('Mizusawa', 141.13, 39.14),
  v('Tono', 141.53, 39.33), v('Hiraizumi', 141.12, 38.99), v('Miyako', 141.94, 39.64), v('Kuji', 141.76, 40.19),
  v('Ofunato', 141.71, 39.08), v('Kesennuma', 141.56, 38.91), v('Ishikoshi', 141.12, 38.75), v('Furukawa', 140.96, 38.57),
  v('Matsushima', 141.05, 38.39), v('Iwanuma', 140.86, 38.1), v('Ogawara', 140.73, 38.05), v('Shiroishi', 140.62, 38.0),
  v('Kori', 140.51, 37.84), v('Nihonmatsu', 140.43, 37.58), v('Motomiya', 140.4, 37.51), v('Sukagawa', 140.37, 37.29),
  v('Yabuki', 140.34, 37.2), v('Soma', 140.91, 37.8), v('Haranomachi', 140.95, 37.64), v('Namie', 140.99, 37.49),
  v('Yumoto', 140.85, 37.01), v('Kitakata', 139.87, 37.65), v('Inawashiro', 140.1, 37.56), v('Akayu', 140.18, 38.05),
  v('Kaminoyama', 140.28, 38.16), v('Tendo', 140.38, 38.36), v('Tateoka', 140.4, 38.49), v('Obanazawa', 140.4, 38.6),
  v('Tsuruoka', 139.83, 38.73), v('Yuzawa', 140.49, 39.16), v('Omagari', 140.48, 39.45), v('Kakunodate', 140.56, 39.6),
  v('Gojome', 140.11, 39.94), v('Noshiro', 140.04, 40.21), v('Takanosu', 140.36, 40.22),
  // The Kanto
  v('Shinagawa', 139.73, 35.62), v('Omori', 139.72, 35.58), v('Kawasaki', 139.7, 35.53), v('Tsurumi', 139.68, 35.51),
  v('Kanagawa', 139.62, 35.48), v('Hodogaya', 139.59, 35.45), v('Totsuka', 139.53, 35.4), v('Kamakura', 139.55, 35.32),
  v('Fujisawa', 139.49, 35.34), v('Chigasaki', 139.41, 35.33), v('Hiratsuka', 139.35, 35.33), v('Oiso', 139.31, 35.31),
  v('Kozu', 139.21, 35.28), v('Atsugi', 139.36, 35.44), v('Fuchu', 139.48, 35.67), v('Tachikawa', 139.41, 35.7),
  v('Ome', 139.27, 35.79), v('Tokorozawa', 139.47, 35.8), v('Akabane', 139.72, 35.78), v('Urawa', 139.65, 35.86),
  v('Ageo', 139.59, 35.97), v('Konosu', 139.52, 36.07), v('Fukaya', 139.28, 36.2), v('Honjo', 139.19, 36.24),
  v('Chichibu', 139.08, 35.99), v('Isesaki', 139.2, 36.32), v('Tomioka', 138.89, 36.26), v('Annaka', 138.89, 36.33),
  v('Shibukawa', 139.0, 36.49), v('Numata', 139.04, 36.65), v('Tatebayashi', 139.54, 36.24), v('Sano', 139.58, 36.31),
  v('Tochigi', 139.73, 36.38), v('Kanuma', 139.75, 36.57), v('Koga', 139.71, 36.18), v('Kasukabe', 139.75, 35.98),
  v('Koshigaya', 139.79, 35.89), v('Ishibashi', 139.81, 36.44), v('Ujiie', 139.94, 36.68), v('Yaita', 139.92, 36.81),
  v('Otawara', 140.02, 36.87), v('Kuroiso', 140.06, 36.97), v('Yuki', 139.88, 36.31), v('Shimodate', 139.98, 36.3),
  v('Moka', 140.01, 36.44), v('Kasama', 140.26, 36.38), v('Tomobe', 140.3, 36.34), v('Ishioka', 140.29, 36.19),
  v('Ushiku', 140.15, 35.98), v('Toride', 140.05, 35.91), v('Abiko', 140.03, 35.86), v('Kashiwa', 139.97, 35.87),
  v('Matsudo', 139.9, 35.79), v('Funabashi', 139.98, 35.7), v('Hitachi Ota', 140.53, 36.54), v('Sukegawa', 140.65, 36.6),
  v('Takahagi', 140.7, 36.72), v('Sawara', 140.5, 35.89), v('Yokaichiba', 140.55, 35.7), v('Togane', 140.37, 35.56),
  v('Mobara', 140.29, 35.43), v('Goi', 140.09, 35.51), v('Kisarazu', 139.93, 35.38), v('Katsuura', 140.31, 35.16),
  v('Kamogawa', 140.1, 35.12),
  // The mountains and the Japan Sea
  v('Otsuki', 138.94, 35.61), v('Uenohara', 139.11, 35.63), v('Enzan', 138.73, 35.7), v('Nirasaki', 138.45, 35.71),
  v('Chino', 138.16, 36.0), v('Shiojiri', 137.95, 36.12), v('Narai', 137.81, 35.97), v('Kiso-Fukushima', 137.69, 35.84),
  v('Komoro', 138.43, 36.33), v('Shinonoi', 138.14, 36.58), v('Iiyama', 138.36, 36.85), v('Takayama', 137.25, 36.14),
  v('Gero', 137.24, 35.81), v('Tajimi', 137.13, 35.33), v('Mizunami', 137.25, 35.37), v('Kashiwazaki', 138.56, 37.36),
  v('Ojiya', 138.79, 37.31), v('Tokamachi', 138.76, 37.13), v('Sanjo', 138.96, 37.63), v('Kamo', 139.04, 37.67),
  v('Niitsu', 139.12, 37.8), v('Shibata', 139.33, 37.95), v('Murakami', 139.48, 38.22), v('Itoigawa', 137.86, 37.03),
  v('Tomari', 137.56, 36.95), v('Uozu', 137.41, 36.81), v('Namerikawa', 137.34, 36.76), v('Tsubata', 136.73, 36.67),
  v('Matto', 136.56, 36.51), v('Komatsu', 136.45, 36.4), v('Daishoji', 136.32, 36.3), v('Takefu', 136.17, 35.9),
  v('Obama', 135.75, 35.49), v('Imazu', 136.03, 35.4),
  // The Tokaido
  v('Matsuda', 139.14, 35.34), v('Gotemba', 138.93, 35.31), v('Susono', 138.9, 35.17), v('Mishima', 138.92, 35.12),
  v('Atami', 139.07, 35.1), v('Ito', 139.1, 34.97), v('Shimoda', 138.94, 34.69), v('Hara', 138.79, 35.13),
  v('Yoshiwara', 138.7, 35.17), v('Fujinomiya', 138.62, 35.22), v('Kanbara', 138.6, 35.12), v('Okitsu', 138.52, 35.05),
  v('Ejiri', 138.48, 35.02), v('Fujieda', 138.26, 34.87), v('Shimada', 138.18, 34.83), v('Kanaya', 138.13, 34.82),
  v('Kakegawa', 138.01, 34.77), v('Fukuroi', 137.92, 34.75), v('Mitsuke', 137.85, 34.72), v('Futamata', 137.81, 34.86),
  v('Maisaka', 137.62, 34.69), v('Washizu', 137.53, 34.72), v('Toyokawa', 137.38, 34.83), v('Gamagori', 137.22, 34.83),
  v('Nishio', 137.06, 34.86), v('Anjo', 137.08, 34.96), v('Kariya', 137.0, 34.99), v('Koromo', 137.15, 35.08),
  v('Seto', 137.08, 35.22), v('Inuyama', 136.94, 35.38), v('Komaki', 136.91, 35.29), v('Ichinomiya', 136.8, 35.3),
  v('Tsushima', 136.74, 35.18), v('Kuwana', 136.69, 35.06), v('Kanbe', 136.58, 34.88), v('Matsusaka', 136.53, 34.58),
  v('Toba', 136.84, 34.48), v('Ueno', 136.13, 34.77), v('Nabari', 136.11, 34.63), v('Tarui', 136.53, 35.37),
  v('Sekigahara', 136.47, 35.36), v('Yasu', 136.03, 35.07), v('Omi-Hachiman', 136.09, 35.13), v('Yokaichi', 136.2, 35.11),
  v('Minakuchi', 136.17, 34.97), v('Katata', 135.91, 35.12),
  // The old capitals
  v('Fushimi', 135.77, 34.94), v('Uji', 135.8, 34.89), v('Kizu', 135.82, 34.74), v('Kameoka', 135.57, 35.01),
  v('Ayabe', 135.26, 35.3), v('Yawata', 135.7, 34.87), v('Yamazaki', 135.68, 34.89), v('Takatsuki', 135.62, 34.85), v('Ibaraki', 135.57, 34.82),
  v('Suita', 135.52, 34.76), v('Ikeda', 135.43, 34.82), v('Itami', 135.4, 34.78), v('Amagasaki', 135.41, 34.73),
  v('Nishinomiya', 135.34, 34.74), v('Sumiyoshi', 135.27, 34.73), v('Sanda', 135.22, 34.89), v('Sasayama', 135.22, 35.07),
  v('Yao', 135.6, 34.63), v('Tondabayashi', 135.6, 34.5), v('Kishiwada', 135.37, 34.46), v('Sano-Izumi', 135.31, 34.41),
  v('Hashimoto', 135.6, 34.32), v('Kainan', 135.21, 34.16), v('Gobo', 135.16, 33.89), v('Shingu', 135.99, 33.73),
  v('Tanbaichi', 135.84, 34.6), v('Sakurai', 135.84, 34.52), v('Yamato-Koriyama', 135.78, 34.65), v('Yoshino', 135.86, 34.37),
  // The Inland Sea and the San'in
  v('Kakogawa', 134.84, 34.76), v('Miki', 134.99, 34.8), v('Nishiwaki', 134.97, 34.99), v('Aboshi', 134.59, 34.8),
  v('Tatsuno', 134.55, 34.86), v('Ako', 134.39, 34.76), v('Kamigori', 134.36, 34.87), v('Mitsuishi', 134.27, 34.78),
  v('Wadayama', 134.85, 35.34), v('Kinosaki', 134.82, 35.62), v('Saidaiji', 134.03, 34.65), v('Takahashi', 133.62, 34.79),
  v('Niimi', 133.47, 34.98), v('Tamashima', 133.67, 34.54), v('Kamogata', 133.59, 34.54), v('Kasaoka', 133.5, 34.51),
  v('Tomo', 133.38, 34.39), v('Fuchu-Bingo', 133.24, 34.57), v('Mihara', 133.08, 34.4), v('Saijo', 132.74, 34.43),
  v('Shobara', 133.02, 34.86), v('Itsukaichi', 132.36, 34.37), v('Iwakuni', 132.21, 34.17), v('Yanai', 132.1, 33.97),
  v('Mitajiri', 131.57, 34.05), v('Ube', 131.25, 33.96), v('Chofu', 130.99, 34.02), v('Hagi', 131.4, 34.4),
  v('Tsuwano', 131.77, 34.47), v('Masuda', 131.84, 34.67), v('Gotsu', 132.23, 35.0), v('Oda', 132.5, 35.19),
  v('Imaichi', 132.75, 35.36), v('Kurayoshi', 133.82, 35.43),
  // Shikoku
  v('Sakaide', 133.86, 34.31), v('Tadotsu', 133.75, 34.27), v('Kan\'onji', 133.66, 34.13), v('Kawanoe', 133.57, 34.01),
  v('Iyo Saijo', 133.18, 33.91), v('Imabari', 133.0, 34.06), v('Ozu', 132.54, 33.51), v('Yawatahama', 132.43, 33.46),
  v('Susaki', 133.28, 33.4), v('Nakamura', 132.93, 32.99), v('Aki', 133.9, 33.51), v('Awa Ikeda', 133.8, 34.03),
  v('Muya', 134.6, 34.18), v('Tomioka-Awa', 134.65, 33.92),
  // Kyushu
  v('Orio', 130.71, 33.86), v('Akama', 130.57, 33.8), v('Futsukaichi', 130.52, 33.5), v('Kanzaki', 130.37, 33.31),
  v('Ogi', 130.2, 33.29), v('Takeo', 130.02, 33.19), v('Arita', 129.88, 33.19), v('Ureshino', 129.99, 33.1),
  v('Kashima', 130.1, 33.1), v('Omura', 129.96, 32.9), v('Isahaya', 130.05, 32.84), v('Shimabara', 130.36, 32.79),
  v('Yanagawa', 130.41, 33.16), v('Yamaga', 130.69, 33.02), v('Tamana', 130.56, 32.93), v('Uto', 130.66, 32.69),
  v('Aso', 131.04, 32.95), v('Hita', 130.94, 33.32), v('Usa', 131.35, 33.53), v('Beppu', 131.49, 33.28),
  v('Usuki', 131.8, 33.12), v('Saiki', 131.89, 32.96), v('Hososhima', 131.66, 32.43), v('Takanabe', 131.5, 32.13),
  v('Miyakonojo', 131.06, 31.72), v('Kobayashi', 130.97, 31.99), v('Hitoyoshi', 130.76, 32.21), v('Minamata', 130.41, 32.21),
  v('Izumi', 130.35, 32.09), v('Akune', 130.2, 32.02), v('Okuchi', 130.62, 32.06), v('Ijuin', 130.4, 31.63),
  v('Kaseda', 130.33, 31.42), v('Ibusuki', 130.63, 31.25), v('Kanoya', 130.85, 31.38), v('Shibushi', 131.09, 31.48),
];
