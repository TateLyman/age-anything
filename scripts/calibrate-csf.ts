/**
 * Calibrates the single free parameter of the neural contrast-loss term (β in
 * Mantiuk & Ramponi's form) END-TO-END through the simulator, on Owsley et
 * al.'s 60s and 70s groups only. The 80s group and Yan et al. 2017 are held
 * out for validation. Usage: node scripts/calibrate-csf.ts
 */
import { recoveredCsf, rmseLog } from "../src/validation/psychophysics.ts";
import { OWSLEY_1983, setNeuralLossBeta } from "../src/science/vision.ts";

const freqs = [0.5, 1, 2, 4, 8, 16];
const base = (age: number) => ({ age, viewingDistanceCm: 300, displayWhiteCdM2: 206, screenDiameterDeg: 10, correction: "progressive" as const, ambientLux: 0 });
const results: { beta: number; train: number; test: number }[] = [];
for (const beta of [0.00195, 0.0024, 0.0028, 0.0030, 0.0032, 0.0034, 0.0036, 0.0040]) {
  setNeuralLossBeta(beta);
  const train = ["60s", "70s"].map((k) => rmseLog(recoveredCsf(freqs, base(OWSLEY_1983[k]!.age)), OWSLEY_1983[k]!.cs));
  const t80 = rmseLog(recoveredCsf(freqs, base(OWSLEY_1983["80s"]!.age)), OWSLEY_1983["80s"]!.cs);
  const r = { beta, train: Math.sqrt((train[0]! ** 2 + train[1]! ** 2) / 2), test: t80 };
  results.push(r);
  console.log(JSON.stringify(r));
}
const best = results.reduce((a, b) => (b.train < a.train ? b : a));
console.log("best (by training RMSE only):", JSON.stringify(best));
