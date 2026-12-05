import { mkdir } from "node:fs/promises";
import { renderVideo } from "../src/server/render";
import { documentarySample } from "../src/shared/documentary-sample";
import { sampleVideo } from "../src/shared/schema";
await mkdir("out", { recursive: true });
const props = {
  ...sampleVideo,
  scenes: [{ ...sampleVideo.scenes[0], durationFrames: 45 }],
};
await renderVideo(props, "out/smoke.mp4", "out/smoke.png", () => {});
console.log("Rendered out/smoke.mp4 and out/smoke.png");

const documentary = {
  ...documentarySample,
  scenes: documentarySample.scenes.map((s) => ({ ...s, durationFrames: 18 })),
};
await renderVideo(
  documentary,
  "out/documentary-smoke.mp4",
  "out/documentary-smoke.png",
  () => {},
);
console.log("Rendered documentary smoke clip");
