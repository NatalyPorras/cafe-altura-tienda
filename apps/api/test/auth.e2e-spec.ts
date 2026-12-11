import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DEMO_ADMIN } from "../src/demo/demo-data.js";
import {
  bodyOf,
  createTestApp,
  type Mensaje,
  TEST_PASSWORD,
} from "./create-app.js";

interface Login {
  accessToken: string;
  user: { name: string; email: string; role: string };
}

// Necesita la base de datos local encendida (npm run db:local).
describe("Acceso al panel (e2e)", () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it("entra con el correo en cualquier formato y devuelve un token", async () => {
    const body = bodyOf<Login>(
      await api()
        .post("/auth/login")
        .send({ email: "  ADMIN@cafealtura.pe ", password: TEST_PASSWORD })
        .expect(200),
    );
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.user).toMatchObject({
      name: DEMO_ADMIN.name,
      email: DEMO_ADMIN.email,
      role: "ADMIN",
    });

    const me = bodyOf<Login["user"]>(
      await api()
        .get("/auth/me")
        .set("Authorization", `Bearer ${body.accessToken}`)
        .expect(200),
    );
    expect(me.email).toBe(DEMO_ADMIN.email);
  });

  it("da el mismo mensaje si falla el correo o la contraseña", async () => {
    const malaClave = bodyOf<Mensaje>(
      await api()
        .post("/auth/login")
        .send({ email: DEMO_ADMIN.email, password: "otra" })
        .expect(401),
    );
    const malCorreo = bodyOf<Mensaje>(
      await api()
        .post("/auth/login")
        .send({ email: "nadie@cafealtura.pe", password: TEST_PASSWORD })
        .expect(401),
    );
    expect(malaClave.message).toBe("Correo o contraseña incorrectos.");
    expect(malCorreo.message).toBe(malaClave.message);
  });

  it("valida el formulario en español", async () => {
    const body = bodyOf<Mensaje>(
      await api()
        .post("/auth/login")
        .send({ email: "no-es-correo", password: "" })
        .expect(400),
    );
    expect(JSON.stringify(body.message)).toContain("Escribe un correo válido.");
  });

  it("sin token, las rutas del panel piden iniciar sesión", async () => {
    const body = bodyOf<Mensaje>(await api().get("/auth/me").expect(401));
    expect(body.message).toBe("Inicia sesión para continuar.");
  });

  it("un token vencido o falso no sirve", async () => {
    await api()
      .get("/auth/me")
      .set("Authorization", "Bearer token-falso")
      .expect(401);
    const vencido = await app
      .get(JwtService)
      .signAsync({ sub: "x" }, { expiresIn: -10 });
    const body = bodyOf<Mensaje>(
      await api()
        .get("/auth/me")
        .set("Authorization", `Bearer ${vencido}`)
        .expect(401),
    );
    expect(body.message).toBe("Tu sesión venció. Inicia sesión de nuevo.");
  });

  it("la tienda es pública: no pide sesión", async () => {
    await api().get("/products").expect(200);
    await api().get("/categories").expect(200);
  });
});
