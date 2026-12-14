import {
  Controller,
  Get,
  Header,
  Param,
  Query,
  StreamableFile,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../auth/auth.decorators.js";
import {
  idParam,
  listProductsSchema,
  type ListProductsQuery,
  slugParam,
} from "./catalog.schemas.js";
import { CatalogService } from "./catalog.service.js";

/** La tienda: todo es público. */
@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get("categories")
  categories() {
    return this.catalog.categories();
  }

  /** GET /products?category=cafe-en-grano&q=chocolate */
  @Get("products")
  list(@Query({ schema: listProductsSchema }) query: ListProductsQuery) {
    return this.catalog.list(query);
  }

  @Get("products/:slug")
  detail(@Param("slug", { schema: slugParam }) slug: string) {
    return this.catalog.detail(slug);
  }

  /**
   * Cada foto tiene su propio id y nunca cambia (una foto nueva es otro id),
   * así que el navegador y la CDN pueden guardarla un año.
   */
  // Una página muestra muchas fotos: no cuentan para el límite por IP.
  @SkipThrottle()
  @Get("images/:id")
  @Header("Cache-Control", "public, max-age=31536000, immutable")
  async image(@Param("id", { schema: idParam }) id: string) {
    const image = await this.catalog.image(id);
    return new StreamableFile(image.data, {
      type: image.contentType,
      length: image.data.byteLength,
    });
  }
}
