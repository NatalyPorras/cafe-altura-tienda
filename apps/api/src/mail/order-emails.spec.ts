import {
  type OrderForEmail,
  orderPaidEmail,
  orderShippedEmail,
} from "./order-emails.js";

const order: OrderForEmail = {
  id: "0193b3a4-7f3e-7000-8000-000000000001",
  number: 1017,
  customerName: "Lucía <b>Ramos</b> Vega",
  customerEmail: "lucia@example.com",
  address: "Av. Arequipa 1234, dpto. 502",
  district: "Miraflores",
  city: "Lima",
  reference: "Frente al parque",
  subtotalCents: 11_000,
  shippingCents: 1200,
  totalCents: 12_200,
  items: [
    {
      productName: "Jaén",
      variantName: "250 g · Fino (espresso)",
      quantity: 2,
      unitPriceCents: 3600,
    },
    {
      productName: "Taza de cerámica",
      variantName: "Terracota",
      quantity: 1,
      unitPriceCents: 3800,
    },
  ],
};

describe("correo de pedido pagado", () => {
  const mail = orderPaidEmail(order, "https://cafealtura.example");

  it("va al cliente con el número del pedido en el asunto", () => {
    expect(mail.to).toBe("lucia@example.com");
    expect(mail.subject).toBe("Recibimos tu pedido 1017 en Café Altura");
  });

  it("lista cada producto con su importe y los totales en soles", () => {
    expect(mail.text).toContain("2 × Jaén · 250 g · Fino (espresso)");
    expect(mail.text).toMatch(/S\/\s?72\.00/);
    expect(mail.text).toMatch(/Envío: S\/\s?12\.00/);
    expect(mail.text).toMatch(/Total pagado: S\/\s?122\.00/);
    expect(mail.text).toContain(
      "Envío a: Av. Arequipa 1234, dpto. 502, Miraflores, Lima",
    );
    expect(mail.text).toContain("Referencia: Frente al parque");
  });

  it("aclara que es un pago de prueba", () => {
    expect(mail.text).toContain("no se cobró dinero real");
    expect(mail.html).toContain("no se cobró dinero real");
  });

  it("dice «Gratis» cuando el envío no se cobra", () => {
    const free = orderPaidEmail(
      { ...order, shippingCents: 0, totalCents: 11_000, reference: null },
      "https://cafealtura.example",
    );
    expect(free.text).toContain("Envío: Gratis");
    expect(free.text).not.toContain("Referencia");
  });

  it("escapa el HTML que venga en los datos del cliente", () => {
    expect(mail.html).not.toContain("<b>Ramos</b>");
    expect(mail.html).toContain("Hola, Lucía.");
  });
});

describe("correo de pedido enviado", () => {
  const mail = orderShippedEmail(order, "https://cafealtura.example");

  it("avisa que va en camino y a qué dirección", () => {
    expect(mail.to).toBe("lucia@example.com");
    expect(mail.subject).toBe("Tu pedido 1017 de Café Altura va en camino");
    expect(mail.text).toContain("Hola, Lucía:");
    expect(mail.text).toContain("Av. Arequipa 1234, dpto. 502, Miraflores");
    expect(mail.html).toContain("pedido 1017");
  });
});
