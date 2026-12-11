import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import type { ListProductsQuery } from "./catalog.schemas.js";
import { matchesSearch } from "./search.js";

// Lo que se lee de cada foto en las listas: nunca los bytes.
const imageFields = {
  id: true,
  alt: true,
  width: true,
  height: true,
} as const;

interface ImageRow {
  id: string;
  alt: string;
  width: number;
  height: number;
}

/** La foto como la usa la web: la dirección es relativa a la API. */
export function toPublicImage(image: ImageRow) {
  return {
    url: `/images/${image.id}`,
    alt: image.alt,
    width: image.width,
    height: image.height,
  };
}

const activeVariants = { where: { active: true } } as const;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /** Categorías con cuántos productos a la venta tiene cada una. */
  async categories() {
    const categories = await this.prisma.category.findMany({
      orderBy: { position: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            products: {
              where: { active: true, variants: { some: { active: true } } },
            },
          },
        },
      },
    });
    return categories.map(({ _count, ...category }) => ({
      ...category,
      productCount: _count.products,
    }));
  }

  /** Productos a la venta, con filtro por categoría y búsqueda. */
  async list({ category, q }: ListProductsQuery) {
    const products = await this.prisma.product.findMany({
      where: {
        active: true,
        variants: { some: { active: true } },
        ...(category && { category: { slug: category } }),
      },
      orderBy: [
        { category: { position: "asc" } },
        { featured: "desc" },
        { name: "asc" },
      ],
      include: {
        category: { select: { name: true, slug: true } },
        variants: {
          ...activeVariants,
          select: { name: true, priceCents: true, stock: true },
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
            product.category.name,
            product.origin,
            product.notes,
            product.description,
            ...product.variants.map((variant) => variant.name),
          ]),
      )
      .map((product) => {
        const prices = product.variants.map((variant) => variant.priceCents);
        return {
          id: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          origin: product.origin,
          notes: product.notes,
          featured: product.featured,
          priceFromCents: Math.min(...prices),
          priceToCents: Math.max(...prices),
          inStock: product.variants.some((variant) => variant.stock > 0),
          image: product.images[0] ? toPublicImage(product.images[0]) : null,
        };
      });
  }

  /** Un producto con sus variantes y todas sus fotos. */
  async detail(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, active: true, variants: { some: { active: true } } },
      include: {
        category: { select: { name: true, slug: true } },
        variants: {
          ...activeVariants,
          orderBy: { position: "asc" },
          select: {
            id: true,
            name: true,
            sku: true,
            priceCents: true,
            stock: true,
          },
        },
        images: { orderBy: { position: "asc" }, select: imageFields },
      },
    });
    if (!product) throw new NotFoundException("No encontramos ese producto.");

    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      category: product.category,
      origin: product.origin,
      notes: product.notes,
      featured: product.featured,
      variants: product.variants,
      images: product.images.map(toPublicImage),
    };
  }

  /** Los bytes de una foto, para servirlos con caché. */
  async image(id: string) {
    const image = await this.prisma.productImage.findUnique({
      where: { id },
      select: { contentType: true, data: true },
    });
    if (!image) throw new NotFoundException("No encontramos esa imagen.");
    return image;
  }
}
