export const phrases = ["TUSHAR MISHRA", "FULL STACK DEVELOPER", "</>"];
// The word drawn in orange at rest, echoing "Mishra" in the page heading.
const accents = ["MISHRA", "DEVELOPER", "/"];

export type Formation = {
  coords: Float32Array;
  /** 1 where a particle belongs to the accent word, else 0. */
  accent: Float32Array;
  area: number;
};

export function sampleFormations(
  width: number,
  height: number,
  count: number,
  family = "Arial",
): Formation[] {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Text sampling unavailable");
  const font = `700 120px ${family}, Arial, sans-serif`;
  return phrases.map((phrase, p) => {
    const lines =
      width < 620 && phrase.includes(" ")
        ? phrase === phrases[0]
          ? ["TUSHAR", "MISHRA"]
          : ["FULL STACK", "DEVELOPER"]
        : [phrase];
    ctx.font = font;
    // Measure the real glyphs so any font sits correctly in the canvas.
    const ascent = Math.ceil(ctx.measureText("H").actualBoundingBoxAscent);
    const pad = Math.ceil(ascent * 0.22);
    const lineHeight = Math.round(ascent * 1.26);
    const widths = lines.map((line) => ctx.measureText(line).width);
    canvas.width = Math.ceil(Math.max(...widths)) + 8;
    canvas.height = lineHeight * (lines.length - 1) + ascent + pad * 2;
    ctx.font = font;
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    const spans = lines.map((line, i) => {
      const baseline = pad + ascent + i * lineHeight;
      ctx.fillText(line, canvas.width / 2, baseline);
      const at = line.lastIndexOf(accents[p]);
      if (at < 0) return null;
      const x0 =
        canvas.width / 2 - widths[i] / 2 + ctx.measureText(line.slice(0, at)).width;
      return {
        x0: x0 - 2,
        x1: x0 + ctx.measureText(accents[p]).width + 2,
        y0: baseline - ascent - pad,
        y1: baseline + pad,
      };
    });
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const ink: number[] = [];
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 160) ink.push(i >>> 2);
    }
    const scale = Math.min(
      (width * 0.93) / canvas.width,
      (height * 0.81) / canvas.height,
      2.3,
    );
    const coords = new Float32Array(count * 3);
    const accent = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const pixel = ink[Math.floor(Math.random() * ink.length)];
      const px = pixel % canvas.width,
        py = Math.floor(pixel / canvas.width);
      coords[i * 3] = (px + Math.random() - canvas.width / 2) * scale;
      coords[i * 3 + 1] = (canvas.height / 2 - py - Math.random()) * scale;
      coords[i * 3 + 2] =
        (Math.random() - 0.5) * Math.min(width, height) * 0.065;
      accent[i] = spans.some(
        (s) => s && px >= s.x0 && px <= s.x1 && py >= s.y0 && py <= s.y1,
      )
        ? 1
        : 0;
    }
    return { coords, accent, area: ink.length * scale * scale };
  });
}
