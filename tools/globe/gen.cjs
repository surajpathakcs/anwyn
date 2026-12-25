const fs = require("fs");
const G = process.argv[2] + "/photo/";
fs.mkdirSync(G, { recursive: true });
const p = __dirname + "/";
const say = {
  day: "The world by day: NASA's Blue Marble Next Generation, August 2004, with the sea floor softened to the colour of deep\n// water, and the sea ice of the Blue Marble of 2002 in the far north.",
  clouds: "Clouds: from NASA's Blue Marble of 2002, taken away over Antarctica, where they can't be told from the ice.",
  lights: "The world by night: city lights from NASA's Black Marble, 2016, without the ice under the moon.",
  height:
    "How high the land is: from NASA's Blue Marble Next Generation, made with the GEBCO_08 grid. Square roots, nearly.",
};
for (const n in say)
  fs.writeFileSync(
    G + n + ".ts",
    `// ${say[n]}\n// See THIRD-PARTY.txt. A map from pole to pole, 180 W at its left edge, as an AVIF in base64.\nexport default "${fs.readFileSync(p + n + ".avif").toString("base64")}";\n`,
  );
const s = JSON.parse(fs.readFileSync(p + "small.json"));
fs.writeFileSync(
  G + "small.ts",
  `// The same photographs as day.ts and clouds.ts, 128 by 64: what's there at once, on the server too.
/** 64 colours, six hex digits each. */
export const PALETTE =
  "${s.pal}";
/** A letter for each pixel, from the north-west. */
export const PIXELS =
  "${s.px}";
`,
);
