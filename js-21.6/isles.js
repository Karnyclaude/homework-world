// All islands besides the main one, in one list. Each file has the same parts: ID, C_, PLACE, STAND, WATER, FANS, CHESTS, PENCILS, LANES, height, colour, models, DOTS, scatter, landmarks, drawMap, update, SKY.
// New islands go at the end: the numbers of the chests and pencils count on in this order, and save codes use them.
import * as SWEET from './sweet.js';
import * as FARM from './farm.js';
import * as CRAM from './cram.js';
import * as DNA from './dna.js';
import { cl } from './util.js';
export { SWEET, FARM, CRAM, DNA };
export const ISLES = [SWEET, FARM, CRAM, DNA], byId = Object.fromEntries(ISLES.map(q => [q.ID, q]));
export const isleAt = (x, z, r = 215) => ISLES.find(q => Math.hypot(x - q.C_.x, z - q.C_.z) < r) || null;
// how far outside of the swimming area of an island, and the nearest point on the line between the main island and it (boats go there)
export function edgeOf(x, z, o) { let best = 1e9; for (const q of ISLES) { const C = q.C_, l = C.x * C.x + C.z * C.z, t = cl((x * C.x + z * C.z) / l, .5, 1), cx = C.x * t, cz = C.z * t, d = Math.hypot(x - cx, z - cz) - 212; if (d < best) { best = d; if (o) { o.x = cx; o.z = cz; o.d = d + 212; } } } return best; }
export const inWorld = (x, z) => Math.hypot(x, z) < 486 || edgeOf(x, z) < 0;
export const DOTS = Object.assign({}, ...ISLES.map(q => q.DOTS));
