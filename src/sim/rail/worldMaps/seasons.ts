// The year on the five sandbox maps: when each map's grain goes to the cars,
// when its rivers freeze, and what the papers say of the weather. It holds only
// tables, so anything may import it.

export interface WorldSeasons {
  /** Grain on the move by the month, January first. It averages 1 over the year. */
  grain: number[];
  /** Coal burned by the month, January first, averaging 1. Without it the map burns most in a northern winter. */
  coal?: number[];
  /** When ice stops the boats and when it lets them go, in months (12.5 is the middle of December), and how far a hard or a mild winter moves each. Without this no water freezes that carries freight. */
  ice?: { close: number; open: number; swing: number };
  /** What the papers say as the ice comes and as it goes, before and after its date. */
  iceWords?: { close: [before: string, after: string]; hardClose: string; open: [before: string, after: string]; lateOpen: string };
  /** And in other months. */
  news: Record<number, string>;
}

export const WORLD_SEASONS: Record<string, WorldSeasons> = {
  // Wheat is cut on the pampas in December, corn is picked in the fall of March, and the coffee comes down from July.
  'world-south-america': {
    grain: [1.3, 1.35, 1.3, 1.2, 1.1, 0.95, 0.9, 0.9, 0.85, 0.75, 0.65, 0.75],
    // Winter south of the line is June to August.
    coal: [0.9, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.15, 1.1, 1, 0.9, 0.9],
    news: {
      1: 'The wheat is cut on the pampas and the sacks are piled at every siding. Grain shipments will be heavy until June.',
      7: 'The coffee is coming down from the hills of São Paulo and Minas, and the sheds at Santos are filling.',
    },
  },
  'world-europe': {
    grain: [0.75, 0.65, 0.65, 0.7, 0.8, 0.8, 0.9, 1.1, 1.3, 1.5, 1.6, 1.25],
    ice: { close: 13, open: 3, swing: 0.6 },
    iceWords: {
      close: ['Ice runs on the Rhine, the Elbe, the Vistula and the Danube about', ', and the barges are laid up. The railroads have the inland freight to themselves until March.'],
      hardClose: 'A hard winter comes early. Ice stops the barges on the Rhine, the Elbe and the Danube about',
      open: ['The ice goes out of the Rhine, the Elbe and the Danube about', '. Grain and coal turn to the barges, and the railroads lose some of their through freight until winter.'],
      lateOpen: 'The ice holds late on the Elbe, the Vistula and the Danube this year. It goes out about',
    },
    news: { 9: 'The harvest is coming in. Grain shipments will build through the autumn.' },
  },
  // The rye is threshed by September, and the peasants haul to the stations on the first snow.
  'world-russia': {
    grain: [1.2, 1.15, 0.95, 0.6, 0.65, 0.7, 0.75, 1, 1.3, 1.35, 1.15, 1.2],
    // The long Russian winter burns far more than the summer.
    coal: [1.3, 1.25, 1.1, 0.9, 0.8, 0.75, 0.75, 0.8, 0.9, 1.05, 1.15, 1.25],
    ice: { close: 11.8, open: 4.5, swing: 0.5 },
    iceWords: {
      close: ['The Volga freezes over about', ', and Petersburg and Taganrog are shut in behind their ice. Everything goes by rail or by sleigh until spring.'],
      hardClose: 'Winter comes early. The Volga and the Dnieper freeze over about',
      open: ['The ice goes out of the Volga about', '. The barges start down to Nizhny and up from Astrakhan, and the railroads lose their through freight until winter.'],
      lateOpen: 'The ice holds late on the Volga this year. It goes out about',
    },
    news: { 9: 'The rye is threshed and the wheat of the South is on its way to the ports. Grain shipments will be heavy until the roads turn to mud.' },
  },
  // The winter rice in January, the wheat of the North from April, and little in the rains.
  'world-india': {
    grain: [1.25, 1.2, 1.15, 1.25, 1.35, 1.15, 0.8, 0.65, 0.6, 0.7, 0.85, 1.05],
    // No one heats a house on the plains, so the mills and the engines burn much the same all year.
    coal: [1.05, 1.05, 1, 1, 0.95, 0.95, 0.95, 0.95, 1, 1, 1.05, 1.05],
    news: {
      4: 'The wheat is cut across the Punjab and the plains of the Ganges, and the stations to Karachi and Bombay are stacked with it. Grain shipments will be heavy until the rains.',
      6: 'The monsoon has broken on the Bombay coast. The country turns green, the banks wash out, and little moves by road until October.',
      10: 'The rains are over. The gangs are out mending the line, and trade picks up with the cool weather.',
    },
  },
  // The rice and the kaoliang are in by October, and the beans of Manchuria move when the roads are frozen hard enough for the carts.
  'world-china': {
    grain: [1.35, 1.1, 0.95, 0.8, 0.75, 0.7, 0.75, 0.85, 1, 1.15, 1.25, 1.35],
    ice: { close: 12, open: 3.1, swing: 0.4 },
    iceWords: {
      close: ['Ice shuts the river at Tientsin about', ', and the Grand Canal and the Liao with it. The North has its railroads and its carts until March.'],
      hardClose: 'A hard winter comes early to the North. Ice shuts the river at Tientsin about',
      open: ['The ice goes out at Tientsin and on the Liao about', '. The junks take back what they lost to the railroads.'],
      lateOpen: 'The ice holds late in the North this year. The river at Tientsin opens about',
    },
    news: { 10: 'The rice and the kaoliang are in. Grain shipments will build until the new year, and in Manchuria the bean carts wait for the roads to freeze.' },
  },
};
