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

test("documentary requests inherit the gateway profile or explicitly select Nemotron via Hermes", async (t) => {
  const modelId = "nvidia/nemotron-3.5-super-vl-120b-a12b";
  const keys = [
    "HERMES_BASE_URL",
    "HERMES_API_KEY",
    "HERMES_MODEL",
    "HERMES_PROVIDER",
  ];
  const previous = keys.map((key) => process.env[key]);
  t.after(() =>
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    }),
  );
  process.env.HERMES_BASE_URL = "http://hermes.test/v1";
  process.env.HERMES_API_KEY = "test-gateway-key";
  delete process.env.HERMES_PROVIDER;
  delete process.env.HERMES_MODEL;
  const bodies: Array<{ model: string; provider?: string }> = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "http://hermes.test/v1/chat/completions");
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer test-gateway-key",
    );
    bodies.push(JSON.parse(init.body as string));
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify(sampleBoard),
            reasoning_content: "ignored",
          },
        },
      ],
    });
  });
  const source = {
    url: "https://example.com/story",
    title: "History",
    description: "",
    text: "History",
    images: [],
  };
  const input = createSchema.parse({
    url: source.url,
    language: "ar",
    style: "documentary",
  });
  await writeStoryboard(source, input, "profile-default");
  assert.equal(bodies[0].model, "hermes-agent");
  assert.equal("provider" in bodies[0], false);

  process.env.HERMES_PROVIDER = "nvidia";
  await assert.rejects(
    writeStoryboard(source, input, "missing-model"),
    /HERMES_MODEL/,
  );
  process.env.HERMES_MODEL = modelId;
  const board = await writeStoryboard(source, input, "explicit-model");
  assert.equal(bodies.length, 2);
  assert.equal(bodies[1].model, modelId);
  assert.equal(bodies[1].provider, "nvidia");
  assert.equal(board.title, sampleBoard.title);
});
