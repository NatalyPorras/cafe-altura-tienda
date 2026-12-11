// Lee el tipo y las medidas de una imagen JPEG, PNG o WebP sin dependencias:
// lo usan el seed y la subida de fotos del panel.

export interface ImageInfo {
  contentType: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
}

export function imageInfo(data: Uint8Array): ImageInfo | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...data.subarray(start, start + length));

  // PNG: firma de 8 bytes y luego el bloque IHDR con ancho y alto.
  if (data.length >= 24 && ascii(1, 3) === "PNG" && ascii(12, 4) === "IHDR") {
    return {
      contentType: "image/png",
      width: view.getUint32(16),
      height: view.getUint32(20),
    };
  }

  // WebP: contenedor RIFF con un bloque VP8, VP8L o VP8X.
  if (data.length >= 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const chunk = ascii(12, 4);
    if (chunk === "VP8 ") {
      return {
        contentType: "image/webp",
        width: view.getUint16(26, true) & 0x3fff,
        height: view.getUint16(28, true) & 0x3fff,
      };
    }
    if (chunk === "VP8L") {
      const bits = view.getUint32(21, true);
      return {
        contentType: "image/webp",
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
    if (chunk === "VP8X") {
      const width = 1 + (data[24] | (data[25] << 8) | (data[26] << 16));
      const height = 1 + (data[27] | (data[28] << 8) | (data[29] << 16));
      return { contentType: "image/webp", width, height };
    }
    return null;
  }

  // JPEG: se recorren los segmentos hasta el que trae las medidas (SOFn).
  if (data.length >= 4 && data[0] === 0xff && data[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < data.length) {
      if (data[offset] !== 0xff) return null;
      const marker = data[offset + 1];
      // Marcadores sin longitud: relleno y reinicios.
      if (marker === 0xff) {
        offset += 1;
        continue;
      }
      if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const length = view.getUint16(offset + 2);
      const isFrame =
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc;
      if (isFrame) {
        return {
          contentType: "image/jpeg",
          height: view.getUint16(offset + 5),
          width: view.getUint16(offset + 7),
        };
      }
      offset += 2 + length;
    }
  }
  return null;
}
