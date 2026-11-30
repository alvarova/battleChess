// 30-biome — los cinco territorios: paleta, luz, niebla, cielo, decorado y clima
const BIOMES = {
  ceniza: {
    name: 'Paso de Ceniza', weather: 'ash',
    hemi: [0x3a4a70, 0x1a100a, .24], moon: [0x8fa6d8, .34, -6, 12, 4],
    fog: [0x0f1218, 18, 34], sky: [0x1c2230, 0x0a0c11],
    tiles: [0x8f7b66, 0x352a23], frame: 0x2a221d, top: 0x5b3d2a,
    strata: [0x5a3b28, 0x7d6f63, 0x3b2b22, 0x8a7a6a],
    decor: { rocks: [14, 0x6b6470], trees: 4, treeCol: 0x3a2a20 }
  },
  hielo: {
    name: 'Hielo Alto', weather: 'snow',
    hemi: [0x5a76a8, 0x232a38, .3], moon: [0xc4d8ff, .44, -5, 12, 6],
    fog: [0x1a2433, 17, 34], sky: [0x2c3d5a, 0x0b1019],
    tiles: [0xaab6c4, 0x46505e], frame: 0x37404c, top: 0xc3cfdc,
    strata: [0xc9d4e0, 0x6d7684, 0x404752, 0x88919e],
    decor: { rocks: [10, 0x8a93a3], pines: 7, mounds: 8 }
  },
  cienaga: {
    name: 'Ciénaga', weather: 'fireflies',
    hemi: [0x3d5a48, 0x101a10, .3], moon: [0x9fc8b0, .28, -6, 12, 2],
    fog: [0x0f1a16, 13, 28], sky: [0x1b2c24, 0x070d0a],
    tiles: [0x7b876a, 0x2d382a], frame: 0x23291c, top: 0x37472b,
    strata: [0x34402a, 0x5d5a44, 0x2a2a1e, 0x6e6a55],
    decor: { rocks: [8, 0x4c5544], trees: 3, treeCol: 0x2c3324, pools: 5, reeds: 10 }
  },
  ascuas: {
    name: 'Ascuas', weather: 'embers',
    hemi: [0x6a2a1c, 0x1a0805, .26], moon: [0xff9a6a, .22, -6, 12, 4],
    fog: [0x1c0c08, 17, 33], sky: [0x2e130c, 0x080404],
    tiles: [0x6e625c, 0x1f1a1a], frame: 0x141010, top: 0x1e1614,
    strata: [0x221a18, 0x3a2420, 0x150f0e, 0x4a2a20],
    decor: { rocks: [12, 0x1c1717], cracks: 12 }
  },
  ocaso: {
    name: 'Meseta del Ocaso', weather: 'dust',
    hemi: [0x7a5a8a, 0x3a2010, .36], moon: [0xffa060, .62, -11, 5, 7],
    fog: [0x2a1a24, 18, 36], sky: [0x5c3352, 0x1a0e18],
    tiles: [0xcfa070, 0x6a3a28], frame: 0x3a2018, top: 0xa65a32,
    strata: [0xb0582f, 0xd0884a, 0x8a3f22, 0xc07040],
    decor: { rocks: [8, 0x9a5a3a], mesas: 4, cacti: 5 }
  }
};
const BIOME_IDS = Object.keys(BIOMES);
