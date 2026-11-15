/** A crop the farmer can tap. */
export type CropTile = { slug: string; nameHi: string };

export interface CropCatalog {
  /** One statement: every crop, in reference order. */
  list(): Promise<CropTile[]>;
}
