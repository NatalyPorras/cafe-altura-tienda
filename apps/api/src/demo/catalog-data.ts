// Catálogo de ejemplo de Café Altura. La marca, sus fincas y sus clientes son
// inventados; las regiones cafetaleras del Perú, no.

export interface DemoVariant {
  name: string;
  sku: string;
  priceCents: number;
  stock: number;
}

export interface DemoProduct {
  slug: string;
  name: string;
  category: "cafe-en-grano" | "cafe-molido" | "accesorios";
  description: string;
  origin?: string;
  notes?: string;
  featured?: boolean;
  /** Texto alternativo de la foto (prisma/fotos/<slug>.jpg). */
  photoAlt: string;
  variants: DemoVariant[];
}

export const DEMO_CATEGORIES = [
  { slug: "cafe-en-grano", name: "Café en grano" },
  { slug: "cafe-molido", name: "Café molido" },
  { slug: "accesorios", name: "Accesorios" },
] as const;

const GRINDS = [
  { name: "Fino (espresso)", code: "F" },
  { name: "Medio (filtrado)", code: "M" },
  { name: "Grueso (prensa francesa)", code: "G" },
] as const;

/** Variantes de café molido: cada peso con cada tipo de molido. */
function ground(
  code: string,
  prices: { "250": number; "500": number },
  stock: Record<string, number>,
): DemoVariant[] {
  return (["250", "500"] as const).flatMap((weight) =>
    GRINDS.map((grind) => ({
      name: `${weight} g · ${grind.name}`,
      sku: `CA-${code}-${weight}-${grind.code}`,
      priceCents: prices[weight],
      stock: stock[`${weight}${grind.code}`] ?? 0,
    })),
  );
}

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    slug: "chanchamayo-clasico",
    name: "Chanchamayo Clásico",
    category: "cafe-en-grano",
    description:
      "Nuestro café de todos los días. Tostado medio, cuerpo redondo y poca acidez: va bien en prensa francesa, en cafetera italiana o con leche.",
    origin: "Chanchamayo, Junín · 1 500 m",
    notes: "Chocolate, nuez y panela",
    featured: true,
    photoAlt:
      "Granos de café tostado en bolsas de papel kraft, vistos desde arriba",
    variants: [
      { name: "250 g", sku: "CA-CHA-250", priceCents: 3800, stock: 40 },
      { name: "500 g", sku: "CA-CHA-500", priceCents: 6800, stock: 25 },
    ],
  },
  {
    slug: "villa-rica-honey",
    name: "Villa Rica Honey",
    category: "cafe-en-grano",
    description:
      "Proceso honey: el grano se seca con parte de su miel, y eso le da un dulzor natural que se nota sin azúcar. Tostado medio claro.",
    origin: "Villa Rica, Pasco · 1 700 m",
    notes: "Panela, frutos rojos y cacao",
    featured: true,
    photoAlt: "Dos manos sostienen un puñado de granos de café tostado",
    variants: [
      { name: "250 g", sku: "CA-VRH-250", priceCents: 4500, stock: 18 },
      { name: "500 g", sku: "CA-VRH-500", priceCents: 8200, stock: 10 },
    ],
  },
  {
    slug: "quillabamba-geisha",
    name: "Quillabamba Geisha",
    category: "cafe-en-grano",
    description:
      "Microlote de la variedad geisha, cosechado a mano. Lo tostamos claro para cuidar sus notas florales; pruébalo en gotero o en prensa francesa.",
    origin: "La Convención, Cusco · 1 900 m",
    notes: "Jazmín, durazno y miel",
    featured: true,
    photoAlt: "Frasco de vidrio lleno de granos de café tostado",
    variants: [
      { name: "250 g", sku: "CA-QGE-250", priceCents: 7900, stock: 4 },
    ],
  },
  {
    slug: "rodriguez-de-mendoza",
    name: "Rodríguez de Mendoza",
    category: "cafe-en-grano",
    description:
      "De la ceja de selva amazonense: acidez brillante, cuerpo medio y un final largo que recuerda al caramelo. Tostado medio.",
    origin: "Rodríguez de Mendoza, Amazonas · 1 800 m",
    notes: "Naranja, caramelo y chocolate con leche",
    photoAlt: "Cuchara de madera con granos de café tostado sobre una mesa",
    variants: [
      { name: "250 g", sku: "CA-RDM-250", priceCents: 4200, stock: 22 },
      { name: "500 g", sku: "CA-RDM-500", priceCents: 7600, stock: 12 },
    ],
  },
  {
    slug: "sandia",
    name: "Sandia",
    category: "cafe-en-grano",
    description:
      "Café lavado de los valles de Puno, secado al sol en camas altas. Tostado claro, taza limpia y delicada.",
    origin: "Sandia, Puno · 1 750 m",
    notes: "Flores blancas, limón y miel de caña",
    photoAlt:
      "Taza de café negro junto a granos de café sobre una mesa de madera",
    variants: [
      { name: "250 g", sku: "CA-SAN-250", priceCents: 4800, stock: 0 },
      { name: "500 g", sku: "CA-SAN-500", priceCents: 8800, stock: 6 },
    ],
  },
  {
    slug: "jaen",
    name: "Jaén",
    category: "cafe-molido",
    description:
      "Molido el mismo día del tostado y empacado en bolsa con válvula para que no pierda aroma. Elige el molido según tu cafetera.",
    origin: "Jaén, Cajamarca · 1 600 m",
    notes: "Chocolate amargo, almendra y pasas",
    featured: true,
    photoAlt: "Café recién molido en un portafiltro",
    variants: ground(
      "JAE",
      { "250": 3600, "500": 6400 },
      { "250F": 15, "250M": 20, "250G": 10, "500F": 8, "500M": 12, "500G": 5 },
    ),
  },
  {
    slug: "blend-altura-espresso",
    name: "Blend Altura Espresso",
    category: "cafe-molido",
    description:
      "Mezcla de cafés de Junín y Cajamarca pensada para espresso: crema densa y un sabor que se sostiene con leche. Tostado medio oscuro.",
    origin: "Junín y Cajamarca",
    notes: "Cacao, caramelo y avellana",
    photoAlt: "Espresso en una taza pequeña sobre un fondo terracota",
    variants: [
      {
        name: "250 g · Fino (espresso)",
        sku: "CA-BAE-250-F",
        priceCents: 3400,
        stock: 30,
      },
      {
        name: "500 g · Fino (espresso)",
        sku: "CA-BAE-500-F",
        priceCents: 6000,
        stock: 14,
      },
    ],
  },
  {
    slug: "descafeinado",
    name: "Descafeinado",
    category: "cafe-molido",
    description:
      "Descafeinado con agua, sin químicos: todo el sabor del Chanchamayo para la taza de la noche.",
    origin: "Chanchamayo, Junín · 1 500 m",
    notes: "Cacao, nuez y vainilla",
    photoAlt: "Café con leche en una taza verde sobre una mesa de madera",
    variants: [
      {
        name: "250 g · Medio (filtrado)",
        sku: "CA-DES-250-M",
        priceCents: 4000,
        stock: 12,
      },
      {
        name: "250 g · Grueso (prensa francesa)",
        sku: "CA-DES-250-G",
        priceCents: 4000,
        stock: 3,
      },
    ],
  },
  {
    slug: "prensa-francesa",
    name: "Prensa francesa de 600 ml",
    category: "accesorios",
    description:
      "Jarra de vidrio de borosilicato y filtro de acero inoxidable. Prepara de 2 a 3 tazas en 4 minutos, sin papel.",
    photoAlt: "Prensa francesa de vidrio con café sobre una mesa de madera",
    variants: [
      { name: "600 ml", sku: "CA-ACC-PRE-600", priceCents: 8900, stock: 9 },
    ],
  },
  {
    slug: "gotero-de-ceramica",
    name: "Gotero de cerámica",
    category: "accesorios",
    description:
      "Gotero cónico para filtros de papel n.º 2. La cerámica guarda el calor y la extracción sale pareja. De 1 a 4 tazas.",
    photoAlt: "Gotero de cerámica preparando café sobre una balanza",
    variants: [
      { name: "Blanco", sku: "CA-ACC-GOT-B", priceCents: 7500, stock: 7 },
      { name: "Negro", sku: "CA-ACC-GOT-N", priceCents: 7500, stock: 5 },
    ],
  },
  {
    slug: "molino-manual",
    name: "Molino manual de muelas cerámicas",
    category: "accesorios",
    description:
      "Regulas el grosor con una perilla, de espresso a prensa francesa. Muelas cerámicas que no calientan el café. Capacidad de 30 g.",
    photoAlt: "Molino manual abierto con granos de café tostado",
    variants: [
      { name: "Único", sku: "CA-ACC-MOL", priceCents: 12900, stock: 3 },
    ],
  },
  {
    slug: "taza-de-ceramica",
    name: "Taza de cerámica artesanal",
    category: "accesorios",
    description:
      "Hecha y pintada a mano por ceramistas de Piura. 300 ml, apta para microondas y lavavajillas.",
    photoAlt: "Taza de cerámica rústica sobre una pila de libros",
    variants: [
      { name: "Terracota", sku: "CA-ACC-TAZ-T", priceCents: 3500, stock: 16 },
      { name: "Verde olivo", sku: "CA-ACC-TAZ-V", priceCents: 3500, stock: 11 },
    ],
  },
  {
    slug: "filtros-de-papel",
    name: "Filtros de papel n.º 2 (100 unidades)",
    category: "accesorios",
    description:
      "Filtros sin blanquear para gotero cónico. Enjuágalos con agua caliente antes de usarlos y no dejan sabor a papel.",
    photoAlt: "Filtro de papel con café molido dentro de un gotero",
    variants: [
      { name: "100 unidades", sku: "CA-ACC-FIL", priceCents: 1800, stock: 2 },
    ],
  },
];
