import type { SpeciesDef } from './types';
import type { SpeciesId } from '../engines/botanical/types';
import { cosmos } from './cosmos';
import { lily } from './lily';
import { rose } from './rose';
import { cherry } from './cherry';
import { hydrangea } from './hydrangea';
import { babysbreath } from './babysbreath';
import { dahlia } from './dahlia';
import { orchid } from './orchid';
import { poppy } from './poppy';
import { abstract } from './abstract';

export const SPECIES: Record<SpeciesId, SpeciesDef> = { cosmos, lily, rose, cherry, hydrangea, babysbreath, dahlia, orchid, poppy, abstract };
export const SPECIES_LIST: SpeciesDef[] = Object.values(SPECIES);
export type { SpeciesDef };
