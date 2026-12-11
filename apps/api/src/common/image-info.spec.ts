import { imageInfo } from "./image-info.js";

const bytes = (...values: number[]) => Uint8Array.from(values);
const text = (value: string) => [...value].map((c) => c.charCodeAt(0));

describe("imageInfo", () => {
  it("lee las medidas de un PNG", () => {
    const png = bytes(
      0x89,
      ...text("PNG"),
      0x0d,
      0x0a,
      0x1a,
      0x0a,
      0,
      0,
      0,
      13,
      ...text("IHDR"),
      0,
      0,
      0x03,
      0x20, // 800
      0,
      0,
      0x02,
      0x58, // 600
    );
    expect(imageInfo(png)).toEqual({
      contentType: "image/png",
      width: 800,
      height: 600,
    });
  });

  it("lee las medidas de un JPEG después de otros segmentos", () => {
    const jpeg = bytes(
      0xff,
      0xd8,
      0xff,
      0xe0,
      0,
      4,
      0,
      0, // APP0 corto
      0xff,
      0xc0,
      0,
      17,
      8,
      0x04,
      0xb0, // alto 1200
      0x03,
      0x20, // ancho 800
      3,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    );
    expect(imageInfo(jpeg)).toEqual({
      contentType: "image/jpeg",
      width: 800,
      height: 1200,
    });
  });

  it("lee las medidas de un WebP con bloque VP8X", () => {
    const webp = bytes(
      ...text("RIFF"),
      0,
      0,
      0,
      0,
      ...text("WEBP"),
      ...text("VP8X"),
      10,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0x7f,
      0x02,
      0x00, // ancho - 1 = 639
      0xdf,
      0x01,
      0x00, // alto - 1 = 479
    );
    expect(imageInfo(webp)).toEqual({
      contentType: "image/webp",
      width: 640,
      height: 480,
    });
  });

  it("devuelve null si no es una imagen conocida", () => {
    expect(
      imageInfo(new TextEncoder().encode("GIF89a no soportado")),
    ).toBeNull();
  });
});
