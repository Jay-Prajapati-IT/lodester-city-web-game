// The player's wardrobe: everyday clothes first, then what comes out of the crates.
import { outfit, pal, hex, FL } from './folk.js';
const o = (n, f, fit, p, x = {}) => Object.assign(outfit({ f, fit, pal: p, bulk: 'avg', temper: 'you', ...x }), { n });
const W = '#f1f0ec', K = '#1d1f25';
export const OUTFITS = [
  o('Street hoodie', 0, ['mhood', 'mhood', 'mtee', 'mhood'], pal('#e0b08c', '#2a1c14', '#2f343d', '#2c3a50', W, { 6: '#d9742b', 7: '#e9e6df' }), { bulk: 'fit', iris: 1 }),
  o('Crop and jeans', 1, ['wlong', 'wtee', 'wtee', 'wtee'], pal('#d9a072', '#3f2a1c', '#c9485b', '#34476a', W, { 6: '#f1ede2' }), { bulk: 'curvy', iris: 2, voice: 1.3, gait: 'sway', fl: FL.makeup }),
  o('Sharp suit', 0, ['msuit', 'msuit', 'msuit', 'msuit'], pal('#ecc3a5', '#17120f', '#1a1e29', '#1a1e29', '#17120f', { 6: '#e9e6df', 7: '#8c1f2c' }), { bulk: 'fit', gait: 'formal', iris: 0 }),
  o('Track star', 1, ['wsold', 'wdress', 'wtee', 'wtee'], pal('#74462c', '#17120f', '#1f8f86', '#1d2026', W, { 6: '#d9b64c' }), { bulk: 'fit', iris: 1, voice: 1.25 }),
  o('Big holiday', 0, ['mbald', 'mbeach', 'mbeach', 'mbeach'], pal('#ecc3a5', '#7a5230', '#d8632f', '#4f7f88', '#6a4830', { 6: '#f2e3a8', 12: '#d9c08a' }), { bulk: 'huge', pat: 8, wear: ['ring', 'sun', 'mous'], gait: 'fat', voice: .75, iris: 3 }),
  o('Red dress', 1, ['wdress', 'wdress', 'wdress', 'wdress'], pal('#cf9a72', '#17120f', '#a3202f', '#a3202f', '#17120f', { 6: '#7d1622' }), { bulk: 'hourglass', gait: 'sway', iris: 8, voice: 1.3, fl: FL.makeup }),
  o('Striped tee', 0, ['mbald', 'mtee', 'mtee', 'mtee'], pal('#563321', '#17120f', '#e9e6df', '#2f3e55', '#8c2f2f', { 6: '#2c5a7d', 12: '#23262d' }), { pat: 1, wear: ['bean'], iris: 1 }),
  o('Night rider', 0, ['mpunk', 'mpunk', 'mpunk', 'mpunk'], pal('#d8a581', '#17120f', '#1c1c22', '#23262d', '#17120f', { 6: '#7f2d33' }), { bulk: 'fit', iris: 2, fl: FL.stubble }),
  o('Iron arms', 0, ['mbald', 'mbeach', 'mhood', 'mhood'], pal('#cf9a72', '#2a1c14', '#23262d', '#3c4652', W, { 6: '#a83232' }), { bulk: 'muscle', wear: ['beard'], gait: 'buff', iris: 1, voice: .8, sc: 1.05 }),
  o('Detective', 0, ['mbald', 'msuit', 'msuit', 'msuit'], pal('#ecc3a5', '#2a1c14', '#8a7650', '#3a3f4b', '#2a1f18', { 6: '#e9e6df', 7: '#3a3f4b', 12: '#5f5340' }), { wear: ['ring', 'fed', 'shades'], gait: 'formal', iris: 0 }),
  o('City girl', 1, ['wsci', 'wsuit', 'wsuit', 'wsuit'], pal('#f2d3bd', '#8c3a1e', '#2b2f38', '#2b2f38', '#17120f', { 6: '#d3b7a4' }), { bulk: 'curvy', gait: 'sway', iris: 2, voice: 1.3, fl: FL.makeup }),
  o('Rebel', 1, ['wpunk', 'wpunk', 'wpunk', 'wpunk'], pal('#ecc3a5', '#b3345f', '#23232a', '#1c1c22', '#17120f', { 6: '#8b2a52' }), { bulk: 'hourglass', gait: 'sway', iris: 6, voice: 1.25, fl: FL.makeup }),
  // ---- from the crates
  o('Gecko suit', 0, ['mswat', 'mswat', 'mswat', 'mswat'], pal('#cf9a72', '#17120f', '#3f8a3a', '#2f6b2c', '#1f4a1d', { 6: '#2b5a28', 7: '#d98a1f', 9: '#234f21', 12: '#3f8a3a', 13: '#d98a1f', 14: '#1d2a1c' }), { suit: 'gecko', bulk: 'fit', iris: 2 }),
  o('Violet Fox', 1, ['wcloak', 'wcloak', 'wcloak', 'wcloak'], pal('#ecc3a5', '#2a1c14', '#4a3380', '#2d2250', '#1f1a34', { 6: '#6c4aa8', 7: '#2d2250', 12: '#4a3380', 13: '#c9a24e', 14: '#5a6068' }), { suit: 'fox', bulk: 'fit', iris: 6, gait: 'sway', fl: FL.makeup, voice: 1.25 }),
  o('Dino onesie', 0, ['mbald', 'mhood', 'mhood', 'mhood'], pal('#e0b08c', '#2a1c14', '#4f9d63', '#4f9d63', '#2f6b45', { 6: '#e2c25a', 7: '#4f9d63', 12: '#4f9d63', 13: '#e2c25a' }), { suit: 'dino', wear: ['dino', 'udino'], iris: 2 }),
  o('Comet Fighter', 0, ['mbald', 'mbeach', 'mhood', 'mhood'], pal('#cf9a72', '#c9d8ff', '#3b2f8c', '#e9e6df', '#23262d', { 6: '#d98a1f', 7: '#d98a1f', 12: '#c9502b', 13: '#c9502b' }), { suit: 'comet', bulk: 'muscle', wear: ['comet', 'scarf'], gait: 'buff', iris: 4, sc: 1.04 }),
  o('Disco Star', 0, ['mbald', 'msuit', 'msuit', 'msuit'], pal('#74462c', '#17120f', '#d5d9e2', '#d5d9e2', '#e9e6df', { 6: '#b3245f', 7: '#23262d', 13: '#e2c25a' }), { suit: 'disco', wear: ['afro', 'star'], iris: 1 }),
  o('Skylark armour', 0, ['mastro', 'mastro', 'mastro', 'mastro'], pal('#cf9a72', '#17120f', '#173f56', '#1c2128', '#c98a3a', { 6: '#c98a3a', 7: '#e9e0cc', 9: '#173f56', 11: '#1c2128', 12: '#173f56', 13: '#c98a3a', 14: '#2a2f38', 15: '#173f56' }), { suit: 'lark', wear: ['lark', 'larkb'], bulk: 'fit', iris: 0, sc: 1.03, fl: FL.metal }),
  // ---- more looks, found in crates
  o('Ranch hand', 0, ['mfarm', 'mfarm', 'mfarm', 'mfarm'], pal('#cf9a72', '#5a3b24', '#a5453c', '#34476a', '#5a3a22', { 6: '#34476a', 12: '#b59a6a', 13: '#6d2a24' }), { suit: 'ranch', bulk: 'fit', iris: 2, fl: FL.stubble }),
  o('Old king', 0, ['mking', 'mking', 'mking', 'mking'], pal('#ecc3a5', '#c9c4bb', '#7a1f2c', '#2b2f3c', '#3a2a20', { 6: '#c9a24e', 7: '#efe8d8', 9: '#2b2f3c', 13: '#d8b03c' }), { suit: 'king', bulk: 'chubby', gait: 'formal', iris: 0 }),
  o('Night witch', 1, ['wwitch', 'wwitch', 'wwitch', 'wwitch'], pal('#f2d3bd', '#17120f', '#2a1f3d', '#1c1622', '#17120f', { 6: '#a3202f', 7: '#1c1622', 12: '#2a1f3d', 13: '#a3202f' }), { suit: 'witch', bulk: 'hourglass', gait: 'sway', iris: 6, voice: 1.25, fl: FL.makeup }),
  o('Moon walker', 0, ['mastro', 'mastro', 'mastro', 'mastro'], pal('#e0b08c', '#2a1c14', '#eef0f3', '#eef0f3', '#c9ced6', { 6: '#d9742b', 7: '#2c5a7d', 9: '#c9ced6', 13: '#d9b64c', 14: '#4a5058' }), { suit: 'moon', iris: 0 }),
  o('Jungle scout', 1, ['wscout', 'wscout', 'wscout', 'wscout'], pal('#cf9a72', '#5a3b24', '#c9b68f', '#6b5a45', '#4a3626', { 6: '#7f2d33' }), { suit: 'scout', bulk: 'fit', iris: 2, voice: 1.25 }),
  o('Strike team', 0, ['mswat', 'mswat', 'mswat', 'mswat'], pal('#cf9a72', '#17120f', '#23272e', '#2b3038', '#141519', { 6: '#2b3038', 7: '#4d535c', 9: '#17181c', 12: '#23272e', 13: '#0f1013', 14: '#1a1b20' }), { suit: 'swat', bulk: 'muscle', iris: 0, gait: 'buff', sc: 1.03 }),
  o('Beach day', 0, ['mbeach', 'mbeach', 'mbeach', 'mbeach'], pal('#cf9a72', '#5a3b24', '#cf9a72', '#c9485b', '#cf9a72', { 6: '#f1ede2', 9: '#e9e6df', 11: '#b98762' }), { suit: 'beachm', bulk: 'muscle', fl: FL.bare, wear: ['shades'], pat: 8, iris: 4 }),
  o('Beach queen', 1, ['wlong', 'wtee', 'wtee', 'wdress'], pal('#cf9a72', '#a6763f', '#a3202f', '#a3202f', '#cf9a72', { 6: '#f1ede2', 11: '#b98762' }), { suit: 'beachw', bulk: 'hourglass', fl: FL.bikini | FL.makeup, gait: 'sway', iris: 4, voice: 1.3 }),
  o('Gold suit', 0, ['mbald', 'msuit', 'msuit', 'msuit'], pal('#cf9a72', '#17120f', '#e8b51f', '#e8b51f', '#f1f0ec', { 6: '#17120f', 7: '#17120f', 13: '#ffe08a' }), { suit: 'jay', bulk: 'fit', wear: ['ring', 'shades'], fl: FL.metal, gait: 'buff', iris: 0 }),
];
void hex; void K;
/** what the crates call them */
export const SUITS = { gecko: 'Gecko suit', fox: 'Violet Fox', dino: 'Dino onesie', comet: 'Comet Fighter', disco: 'Disco Star', lark: 'Skylark armour', ranch: 'Ranch hand', king: 'Old king', witch: 'Night witch', moon: 'Moon walker', scout: 'Jungle scout', swat: 'Strike team', beachm: 'Beach day', beachw: 'Beach queen' };
/** hats that need short hair underneath */
export const HATS = new Set(['cap', 'sun', 'bean', 'helm', 'fed', 'cop', 'chef', 'flat', 'mask', 'gecko', 'dino', 'fox', 'lark']);
export const COPY = ['f', 'fit', 'wear', 'pal', 'shape', 'bd', 'fl', 'col', 'bulk', 'gait', 'pat', 'iris', 'sc', 'voice'];
