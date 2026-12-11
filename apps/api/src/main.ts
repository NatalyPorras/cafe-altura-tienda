import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { configureApp } from "./setup.js";

async function bootstrap() {
  // rawBody: el webhook de Stripe verifica la firma con el cuerpo original.
  const app = configureApp(
    await NestFactory.create(AppModule, { rawBody: true }),
  );
  const config = app.get(ConfigService);

  // API_PORT en local; PORT lo pone el hosting.
  await app.listen(
    config.get<number>("API_PORT") ?? config.get<number>("PORT", 4000),
  );
}
await bootstrap();
