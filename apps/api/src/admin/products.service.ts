import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { toPublicImage } from "../catalog/catalog.service.js";
import { matchesSearch, slugify } from "../catalog/search.js";
import { imageInfo } from "../common/image-info.js";
import { rethrowUnique } from "../common/prisma-errors.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type {
  AdminProductsQuery,
  CreateProductInput,
  CreateVariantInput,
  UpdateProductInput,
  UpdateVariantInput,
} from "./products.schemas.js";

/** Con este stock o menos, la variante sale como «poco stock». */
export const LOW_STOCK = 5;
export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/** Lo que deja Multer de un archivo subido (se guarda en memoria). */
export interface UploadedImage {
  buffer: Buffer;
  size: number;
}

const imageFields = { id: true, alt: true, width: true, height: true } as const;

/**
 * Productos para el panel: incluye los inactivos y las variantes sin stock.
 * Nada se borra si ya tiene pedidos; para sacarlo de la tienda se desactiva.
 */
@Injectable()
export class ProductsAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ q, category }: AdminProductsQuery) {
    const products = await this.prisma.product.findMany({
      where: category ? { category: { slug: category } } : {},
      orderBy: [{ category: { position: "asc" } }, { name: "asc" }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          orderBy: { position: "asc" },
          select: { name: true, priceCents: true, stock: true, active: true },
        },
        images: { orderBy: { position: "asc" }, take: 1, select: imageFields },
      },
    });

    return products
      .filter(
        (product) =>
          !q ||
          matchesSearch(q, [
            product.name,
            product.slug,
            product.origin,
            product.category.name,
          ]),
      )
      .map(({ variants, images, ...product }) => {
        const active = variants.filter((variant) => variant.active);
        const prices = active.map((variant) => variant.priceCents);
        return {
          id: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          active: product.active,
          featured: product.featured,
          variantCount: variants.length,
          activeVariantCount: active.length,
          stock: active.reduce((sum, variant) => sum + variant.stock, 0),
          lowStockCount: active.filter((variant) => variant.stock <= LOW_STOCK)
            .length,
          priceFromCents: prices.length ? Math.min(...prices) : null,
          priceToCents: prices.length ? Math.max(...prices) : null,
          // Visible en la tienda: activo y con al menos una variante activa.
          visible: product.active && active.length > 0,
          image: images[0] ? toPublicImage(images[0]) : null,
        };
      });
  }

  async detail(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          orderBy: { position: "asc" },
          include: { _count: { select: { orderItems: true } } },
        },
        images: { orderBy: { position: "asc" }, select: imageFields },
      },
    });
    if (!product) throw new NotFoundException("No encontramos ese producto.");

    const { variants, images, ...rest } = product;
    return {
      ...rest,
      visible: product.active && variants.some((variant) => variant.active),
      variants: variants.map(({ _count, ...variant }) => ({
        ...variant,
        orderCount: _count.orderItems,
      })),
      images: images.map((image) => ({
        id: image.id,
        ...toPublicImage(image),
      })),
    };
  }

  async create({ slug, ...input }: CreateProductInput) {
    const finalSlug = slug ?? slugify(input.name);
    if (!finalSlug) {
      throw new BadRequestException(
        "Escribe una dirección para el producto, por ejemplo «cafe-de-jaen».",
      );
    }
    await this.assertCategory(input.categoryId);
    try {
      const product = await this.prisma.product.create({
        data: { ...input, slug: finalSlug },
      });
      return this.detail(product.id);
    } catch (error) {
      rethrowUnique(error, slugTaken(finalSlug));
    }
  }

  async update(id: string, input: UpdateProductInput) {
    await this.assertProduct(id);
    if (input.categoryId) await this.assertCategory(input.categoryId);
    try {
      await this.prisma.product.update({ where: { id }, data: input });
    } catch (error) {
      rethrowUnique(error, slugTaken(input.slug ?? ""));
    }
    return this.detail(id);
  }

  async remove(id: string) {
    await this.assertProduct(id);
    const sold = await this.prisma.orderItem.count({
      where: { variant: { productId: id } },
    });
    if (sold > 0) {
      throw new ConflictException(
        "Este producto ya tiene pedidos, así que no se puede borrar. Desactívalo para sacarlo de la tienda.",
      );
    }
    await this.prisma.product.delete({ where: { id } });
  }

  // ---------- Variantes ----------

  async createVariant(productId: string, input: CreateVariantInput) {
    await this.assertProduct(productId);
    const last = await this.prisma.variant.aggregate({
      where: { productId },
      _max: { position: true },
    });
    try {
      await this.prisma.variant.create({
        data: {
          ...input,
          productId,
          position: (last._max.position ?? -1) + 1,
        },
      });
    } catch (error) {
      rethrowUnique(error, skuTaken(input.sku));
    }
    return this.detail(productId);
  }

  async updateVariant(id: string, input: UpdateVariantInput) {
    const variant = await this.findVariant(id);
    try {
      await this.prisma.variant.update({ where: { id }, data: input });
    } catch (error) {
      rethrowUnique(error, skuTaken(input.sku ?? ""));
    }
    return this.detail(variant.productId);
  }

  async removeVariant(id: string) {
    const variant = await this.findVariant(id);
    const sold = await this.prisma.orderItem.count({
      where: { variantId: id },
    });
    if (sold > 0) {
      throw new ConflictException(
        "Esta variante ya tiene pedidos, así que no se puede borrar. Desactívala para dejar de venderla.",
      );
    }
    await this.prisma.variant.delete({ where: { id } });
    return this.detail(variant.productId);
  }

  // ---------- Fotos ----------

  async addImage(
    productId: string,
    file: UploadedImage | undefined,
    alt: string,
  ) {
    await this.assertProduct(productId);
    if (!file || file.size === 0) {
      throw new BadRequestException("Elige una foto para subir.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new BadRequestException("La foto pesa más de 3 MB.");
    }
    const data = new Uint8Array(file.buffer);
    const info = imageInfo(data);
    if (!info) {
      throw new BadRequestException("La foto tiene que ser JPG, PNG o WebP.");
    }
    if (info.width < 400 || info.height < 400) {
      throw new BadRequestException(
        "La foto es muy pequeña: tiene que medir al menos 400 × 400 píxeles.",
      );
    }

    const existing = await this.prisma.productImage.aggregate({
      where: { productId },
      _count: { _all: true },
      _max: { position: true },
    });
    if (existing._count._all >= MAX_IMAGES) {
      throw new ConflictException(
        `Cada producto puede tener hasta ${MAX_IMAGES} fotos. Borra una para subir otra.`,
      );
    }

    await this.prisma.productImage.create({
      data: {
        productId,
        alt,
        ...info,
        data,
        position: (existing._max.position ?? -1) + 1,
      },
    });
    return this.detail(productId);
  }

  async updateImage(id: string, alt: string) {
    const image = await this.findImage(id);
    await this.prisma.productImage.update({ where: { id }, data: { alt } });
    return this.detail(image.productId);
  }

  /** Las fotos en el orden dado; la primera es la que sale en el catálogo. */
  async reorderImages(productId: string, ids: string[]) {
    await this.assertProduct(productId);
    const images = await this.prisma.productImage.findMany({
      where: { productId },
      select: { id: true },
    });
    const current = new Set(images.map((image) => image.id));
    if (ids.length !== current.size || !ids.every((id) => current.has(id))) {
      throw new BadRequestException(
        "Las fotos cambiaron mientras ordenabas. Recarga la página.",
      );
    }
    await this.prisma.$transaction(
      ids.map((id, position) =>
        this.prisma.productImage.update({ where: { id }, data: { position } }),
      ),
    );
    return this.detail(productId);
  }

  async removeImage(id: string) {
    const image = await this.findImage(id);
    await this.prisma.productImage.delete({ where: { id } });
    return this.detail(image.productId);
  }

  // ---------- Comprobaciones ----------

  private async assertProduct(id: string) {
    const found = await this.prisma.product.count({ where: { id } });
    if (!found) throw new NotFoundException("No encontramos ese producto.");
  }

  private async assertCategory(id: string) {
    const found = await this.prisma.category.count({ where: { id } });
    if (!found) throw new BadRequestException("Esa categoría no existe.");
  }

  private async findVariant(id: string) {
    const variant = await this.prisma.variant.findUnique({
      where: { id },
      select: { productId: true },
    });
    if (!variant) throw new NotFoundException("No encontramos esa variante.");
    return variant;
  }

  private async findImage(id: string) {
    const image = await this.prisma.productImage.findUnique({
      where: { id },
      select: { productId: true },
    });
    if (!image) throw new NotFoundException("No encontramos esa foto.");
    return image;
  }
}

const slugTaken = (slug: string) =>
  `Ya hay un producto con la dirección «${slug}». Elige otra.`;
const skuTaken = (sku: string) =>
  `Ya hay una variante con el SKU ${sku}. Cada SKU tiene que ser único.`;
