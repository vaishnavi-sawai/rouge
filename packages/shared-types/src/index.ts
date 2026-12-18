export type HealthStatus = "ok" | "degraded" | "error";

export interface HealthResponse {
  status: HealthStatus;
  service: string;
}

export type AllowedImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface PhotoResponse {
  id: string;
  originalName: string;
  mimeType: AllowedImageMimeType;
  sizeBytes: number;
  width: number;
  height: number;
  url: string;
  createdAt: string;
}

export interface PhotoUploadResponse {
  id: string;
  photo: PhotoResponse;
}

export type FaceRegionName =
  | "left_cheek"
  | "right_cheek"
  | "forehead"
  | "jaw"
  | "neck"
  | "left_eye"
  | "right_eye"
  | "upper_lip"
  | "lower_lip"
  | "hair";

export interface LandmarkPoint {
  index: number;
  x: number;
  y: number;
  z: number;
}

export interface RegionPolygon {
  name: FaceRegionName;
  /** Pixel-space polygon vertices [x, y]. */
  polygon: Array<[number, number]>;
}

export interface FaceAnalysisResponse {
  id: string;
  photoId: string;
  detectionConfidence: number;
  landmarks: LandmarkPoint[];
  regions: RegionPolygon[];
  warnings: string[];
  imageWidth: number;
  imageHeight: number;
  createdAt: string;
}

export interface RawRegionColourMeasurements {
  name: FaceRegionName | string;
  sampleCount: number;
  effectiveSampleCount: number;
  rgbMean: number[];
  rgbMedian: number[];
  rgbStd: number[];
}

export interface DerivedRegionColourMeasurements {
  name: FaceRegionName | string;
  meanL: number;
  medianL: number;
  meanA: number;
  medianA: number;
  meanB: number;
  medianB: number;
  chroma: number;
  hue: number;
  meanChroma: number;
  medianChroma: number;
  meanHue: number;
  medianHue: number;
  stdL: number;
  stdA: number;
  stdB: number;
  stdChroma: number;
  stdHue: number;
  sampleCount: number;
  effectiveSampleCount: number;
}

export interface ColourAnalysisResponse {
  id: string;
  photoId: string;
  faceAnalysisId: string | null;
  version: string;
  assumptions: Record<string, unknown>;
  rawMeasurements: RawRegionColourMeasurements[];
  derivedMeasurements: DerivedRegionColourMeasurements[];
  warnings: string[];
  createdAt: string;
}

export interface FeatureRegistryEntry {
  name: string;
  formula: string;
  unit: string;
  source: string;
  version: string;
}

export interface RepresentativeColour {
  L: number;
  a: number;
  b: number;
  C: number;
  h: number;
  sampleCount: number;
  sourceRegions: string[];
}

export interface ColourRelationship {
  deltaL: number;
  deltaC: number;
  deltaH: number;
  deltaE2000: number;
}

export interface PersonalColourProfileResponse {
  id: string;
  photoId: string;
  colourAnalysisId: string | null;
  version: string;
  representatives: Record<string, RepresentativeColour>;
  relationships: Record<string, ColourRelationship>;
  featureVector: Record<string, number>;
  featureRegistry: FeatureRegistryEntry[];
  warnings: string[];
  createdAt: string;
}

export type ProductCategory =
  | "lipstick"
  | "blush"
  | "foundation"
  | "eyeshadow";

export type ProductFinish =
  | "matte"
  | "satin"
  | "demigloss"
  | "gloss"
  | "cream"
  | "powder"
  | "liquid"
  | "balm"
  | "other";

export type MeasurementMethod =
  | "physical_sample"
  | "website_image_estimate"
  | "other";

export type WearFrequency =
  | "never"
  | "rarely"
  | "sometimes"
  | "often"
  | "daily";

export interface BrandResponse {
  id: string;
  name: string;
  createdAt: string;
}

export interface ShadeColourResponse {
  id: string;
  shadeId: string;
  L: number;
  a: number;
  b: number;
  C: number;
  h: number;
  measurementMethod: MeasurementMethod;
  notes: string | null;
  createdAt: string;
}

export interface ShadeRatingResponse {
  id: string;
  shadeId: string;
  lookRating: number;
  wouldBuyAgain: boolean;
  wearFrequency: WearFrequency;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShadeResponse {
  id: string;
  productId: string;
  name: string;
  colour: ShadeColourResponse | null;
  rating: ShadeRatingResponse | null;
  createdAt: string;
}

export interface ProductResponse {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  category: ProductCategory;
  finish: ProductFinish;
  shades: ShadeResponse[];
  createdAt: string;
}

export interface CreateProductRequest {
  brandName: string;
  productName: string;
  category: ProductCategory;
  finish: ProductFinish;
  shadeName: string;
  L: number;
  a: number;
  b: number;
  measurementMethod: MeasurementMethod;
  colourNotes?: string | null;
}

export interface UpsertShadeRatingRequest {
  lookRating: number;
  wouldBuyAgain: boolean;
  wearFrequency: WearFrequency;
  notes?: string | null;
}

export interface ProductSkinDeltas {
  shadeId: string;
  deltaL: number;
  deltaC: number;
  deltaH: number;
  deltaE2000: number;
  contrast: number;
}

export interface PatternPoint {
  shadeId: string;
  brandName: string;
  productName: string;
  shadeName: string;
  category: ProductCategory;
  finish: ProductFinish;
  L: number;
  a: number;
  b: number;
  C: number;
  h: number;
  lookRating: number;
  wouldBuyAgain: boolean;
  wearFrequency: WearFrequency;
  deltaL: number;
  deltaC: number;
  deltaH: number;
  deltaE2000: number;
  contrast: number;
}

export interface CorrelationStat {
  x: string;
  y: string;
  n: number;
  pearson: number | null;
  spearman: number | null;
  caveat: string | null;
}

export interface PatternsAnalysisResponse {
  profileId: string;
  photoId: string;
  skin: { L: number; a: number; b: number; C: number; h: number };
  n: number;
  points: PatternPoint[];
  correlations: CorrelationStat[];
  warnings: string[];
}

export interface ModelSummary {
  name: string;
  description: string;
  mae: number | null;
  r2: number | null;
  beatsBaseline: boolean | null;
  n: number;
  coefficients?: Record<string, number> | null;
}

export interface ModelsAnalysisResponse {
  profileId: string;
  photoId: string;
  n: number;
  models: ModelSummary[];
  warnings: string[];
}
