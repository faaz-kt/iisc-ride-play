// Every designed building in one list (src/design.js explains the parts they are made of). Later files win over earlier ones.
import { DESIGNS_A } from './designs_a.js?v=270102215313';
import { DESIGNS_B } from './designs_b.js?v=270102215313';
import { DESIGNS_C } from './designs_c.js?v=270102215313';
import { DESIGNS_D } from './designs_d.js?v=270102215313';
import { DESIGNS_E } from './designs_e.js?v=270102215313';
import { DESIGNS_F } from './designs_f.js?v=270102215313';
import { DESIGNS_G } from './designs_g.js?v=270102215313';
import { DESIGNS_H } from './designs_h.js?v=270102215313';
import { DESIGNS_I } from './designs_i.js?v=270102215313';
import { DESIGNS_J } from './designs_j.js?v=270102215313';
import { DESIGNS_K } from './designs_k.js?v=270102215313';
import { DESIGNS_M } from './designs_m.js?v=270102215313';
import { DESIGNS_N } from './designs_n.js?v=270102215313';
import { DESIGNS_O } from './designs_o.js?v=270102215313';
import { DESIGNS_P } from './designs_p.js?v=270102215313';
import { DESIGNS_Q } from './designs_q.js?v=270102215313';
import { DESIGNS_L } from './designs_l.js?v=270102215313';
import { DESIGNS_T } from './designs_types.js?v=270102215313';

// building key -> {
//   build(k)                       makes the parts
//   plants: (d) => [[s, o, radius], ...]   shrubs
//   trees: (d) => [[s, o, crown radius, 'rain'], ...]   trees of its own, in a courtyard for instance
//   open: [[s0, s1, o0, o1], ...]  lawn that is open in real photos: no surveyed trees there
//   lamp: [s, o, y]                where its entrance lamp hangs (not given: 1.3 out from the door)
//   door: 2.5                      the entrance is this far along the front wall from its middle (the path and the clear ground follow it)
//   front: 3                       the number of the wall with the entrance, if it is not the one that looks at the nearest road
//   posts: [[s, o, radius], ...]   columns and posts you can bump into, instead of the two of an ordinary porch
//   walk: true                     it lays its own path or forecourt
//   bare: true                     it makes its own roof as well: the plain walls and roof are hidden
//   roof: [kind, rise, colour, inset]   another plain roof than the one in ROOF, src/buildings.js: 'flat', 'tile' or 'sheet' }
export const DESIGN = { ...DESIGNS_L, ...DESIGNS_T, ...DESIGNS_A, ...DESIGNS_B, ...DESIGNS_C, ...DESIGNS_D, ...DESIGNS_E, ...DESIGNS_F, ...DESIGNS_G, ...DESIGNS_H, ...DESIGNS_I, ...DESIGNS_J, ...DESIGNS_K, ...DESIGNS_M,
  ...DESIGNS_N, ...DESIGNS_O, ...DESIGNS_P, ...DESIGNS_Q };
