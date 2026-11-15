import type { CropCatalog, CropTile } from "../ports/cropCatalog";

/** The crop tiles on the farmer's home screen (docs/03, screen 2). */
export function listCrops(catalog: CropCatalog): Promise<CropTile[]> {
  return catalog.list();
}
