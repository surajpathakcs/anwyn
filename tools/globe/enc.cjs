const sharp = require("sharp");
const fs = require("fs");
const p = __dirname + "/";
(async () => {
  let sum = 0;
  for (const a of process.argv.slice(2)) {
    const [n, w, q] = a.split(",");
    const s = sharp(p + n + ".png").resize(+w, w / 2, { kernel: "lanczos3" });
    const b = await s.avif({ quality: +q, effort: 5, chromaSubsampling: "4:2:0" }).toBuffer();
    fs.writeFileSync(p + n + ".avif", b);
    sum += b.length;
    console.log(n, w, q, b.length);
  }
  console.log(sum);
})();
