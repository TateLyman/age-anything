/**
 * The simulation engine on its own (no browser needed): give it an RGBA
 * image and viewing conditions, get back what an older eye receives.
 */

export { decodePng, encodePng } from "../util/png.ts";
export type { LinearImage, RgbaImage } from "./image.ts";
export { toLinear, toRgba } from "./image.ts";
export type { Stage, VisionParams, VisionSummary } from "./pipeline.ts";
export { ALL_STAGES, simulateToRgba, simulateVision } from "./pipeline.ts";
export { simulateTiled } from "./tiles.ts";
