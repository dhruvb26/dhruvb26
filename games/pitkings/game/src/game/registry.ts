/** Who can fight, and where. The only shared file that names a hero or an arena. */

import { colosseum } from "./arenas/colosseum/arena";
import type { Arena } from "./arenas/define";
import type { Hero } from "./heroes/define";
import { vyre } from "./heroes/vyre/hero";

export const HEROES: [Hero, ...Hero[]] = [vyre];
export const ARENAS: [Arena, ...Arena[]] = [colosseum];
