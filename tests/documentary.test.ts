import { test } from "node:test";
import assert from "node:assert/strict";
import { createSchema, documentaryBoardSchema } from "../src/shared/schema";
import { sampleBoard } from "../src/shared/documentary-sample";
import { writeStoryboard } from "../src/server/hermes";

test("legacy submissions preserve their stored input shape; documentary jobs have a separate identity", () => {
  const url = "https://example.com/story",
    legacy = createSchema.parse({ url });
  assert.equal("style" in legacy, false);
  assert.equal(
    JSON.stringify(
      createSchema.parse({ url, style: "explainer", useSourceImages: false }),
    ),
    JSON.stringify(legacy),
  );
  assert.equal("useSourceImages" in legacy, false);
  assert.notDeepEqual(
    createSchema.parse({ url, style: "documentary" }),
    legacy,
  );
  assert.ok(!createSchema.safeParse({ url, style: "unknown" }).success);
});
test("documentary validation checks historical coverage and allows documented source gaps", () => {
  assert.ok(documentaryBoardSchema.safeParse(sampleBoard).success);
  const remaining = sampleBoard.scenes.filter((s) => s.visual?.kind !== "map");
  assert.ok(
    !documentaryBoardSchema.safeParse({ ...sampleBoard, scenes: remaining })
      .success,
  );
  assert.ok(
    documentaryBoardSchema.safeParse({
      ...sampleBoard,
      scenes: remaining,
      mapOmission: "No geographical context in source.",
    }).success,
  );
  assert.ok(
    !documentaryBoardSchema.safeParse({
      ...sampleBoard,
      scenes: remaining.filter((s) => s.id !== "signature"),
      mapOmission: "No geography.",
    }).success,
  );
});
test("documentary director respects photo permission and requires documentary visuals", async () => {
  process.env.HERMES_BASE_URL = "http://localhost:8642/v1";
  process.env.HERMES_API_KEY = "test";
  const url = "https://example.com/article",
    images = [url + "/photo.jpg"];
  const source = {
    url,
    title: "History",
    text: "Evidence",
    description: "",
    images,
  };
  const original = globalThis.fetch;
  try {
    for (const allow of [false, true]) {
      const input = createSchema.parse({
        url,
        style: "documentary",
        ...(allow && { useSourceImages: true }),
      });
      globalThis.fetch = async (_, options) => {
        const { messages } = JSON.parse(options!.body as string);
        assert.match(messages[0].content, /silent|intertitle/i);
        assert.deepEqual(
          JSON.parse(messages[1].content).source.images,
          allow ? images : [],
        );
        return Response.json({
          choices: [{ message: { content: JSON.stringify(sampleBoard) } }],
        });
      };
      assert.equal(
        (await writeStoryboard(source, input, "fixture")).scenes.length,
        sampleBoard.scenes.length,
      );
    }
    globalThis.fetch = async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                ...sampleBoard,
                scenes: sampleBoard.scenes.map(({ visual, ...s }) => s),
              }),
            },
          },
        ],
      });
    await assert.rejects(
      writeStoryboard(
        source,
        createSchema.parse({ url, style: "documentary" }),
        "invalid",
      ),
      /documentary visual/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
