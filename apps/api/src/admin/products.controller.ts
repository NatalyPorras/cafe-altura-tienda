import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { z } from "zod";
import { idParam } from "../catalog/catalog.schemas.js";
import {
  type AdminProductsQuery,
  adminProductsQuery,
  type CreateProductInput,
  createProductSchema,
  type CreateVariantInput,
  createVariantSchema,
  reorderImagesSchema,
  type UpdateProductInput,
  updateImageSchema,
  updateProductSchema,
  type UpdateVariantInput,
  updateVariantSchema,
  uploadImageSchema,
} from "./products.schemas.js";
import {
  MAX_IMAGE_BYTES,
  ProductsAdminService,
  type UploadedImage,
} from "./products.service.js";

/** Catálogo para el panel: solo con sesión de administración. */
@Controller("admin")
export class ProductsAdminController {
  constructor(private readonly products: ProductsAdminService) {}

  @Get("products")
  list(@Query({ schema: adminProductsQuery }) query: AdminProductsQuery) {
    return this.products.list(query);
  }

  @Get("products/:id")
  detail(@Param("id", { schema: idParam }) id: string) {
    return this.products.detail(id);
  }

  @Post("products")
  create(@Body({ schema: createProductSchema }) body: CreateProductInput) {
    return this.products.create(body);
  }

  @Patch("products/:id")
  update(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: updateProductSchema }) body: UpdateProductInput,
  ) {
    return this.products.update(id, body);
  }

  @Delete("products/:id")
  @HttpCode(204)
  remove(@Param("id", { schema: idParam }) id: string) {
    return this.products.remove(id);
  }

  @Post("products/:id/variants")
  createVariant(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: createVariantSchema }) body: CreateVariantInput,
  ) {
    return this.products.createVariant(id, body);
  }

  @Patch("variants/:id")
  updateVariant(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: updateVariantSchema }) body: UpdateVariantInput,
  ) {
    return this.products.updateVariant(id, body);
  }

  @Delete("variants/:id")
  removeVariant(@Param("id", { schema: idParam }) id: string) {
    return this.products.removeVariant(id);
  }

  /** Formulario multipart con `file` (JPG, PNG o WebP) y `alt`. */
  @Post("products/:id/images")
  @UseInterceptors(
    // Multer corta las fotos enormes; el límite real (3 MB) lo revisa el
    // servicio, para responder en español.
    FileInterceptor("file", {
      limits: { fileSize: 4 * MAX_IMAGE_BYTES, files: 1 },
    }),
  )
  addImage(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: uploadImageSchema })
    body: z.output<typeof uploadImageSchema>,
    @UploadedFile() file: UploadedImage | undefined,
  ) {
    return this.products.addImage(id, file, body.alt);
  }

  @Put("products/:id/images/order")
  reorderImages(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: reorderImagesSchema })
    body: z.output<typeof reorderImagesSchema>,
  ) {
    return this.products.reorderImages(id, body.ids);
  }

  @Patch("images/:id")
  updateImage(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: updateImageSchema })
    body: z.output<typeof updateImageSchema>,
  ) {
    return this.products.updateImage(id, body.alt);
  }

  @Delete("images/:id")
  removeImage(@Param("id", { schema: idParam }) id: string) {
    return this.products.removeImage(id);
  }
}
