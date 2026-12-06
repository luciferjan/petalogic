import type { SceneBuilder } from '../engines/botanical/builder';
import type { Collection, SpeciesId } from '../engines/botanical/types';

export interface SpeciesDef {
  id: SpeciesId; name: string; latin: string; countLabel: string; blurb: string; collection: Collection;
  build: (b: SceneBuilder) => void;
}
