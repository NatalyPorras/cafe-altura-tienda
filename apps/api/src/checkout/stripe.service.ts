import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Stripe from "stripe";

const NOT_CONFIGURED =
  "Los pagos no están configurados en este momento. Intenta más tarde.";

/**
 * Lo único que la API usa de Stripe: abrir una sesión de Checkout y
 * verificar la firma de los webhooks. Está aparte para que los tests lo
 * reemplacen sin llamar a Stripe.
 */
@Injectable()
export class StripeService {
  private readonly client?: Stripe;
  private readonly webhookSecret?: string;

  constructor(config: ConfigService) {
    const key = config.get<string>("STRIPE_SECRET_KEY");
    this.client = key ? new Stripe(key, { maxNetworkRetries: 2 }) : undefined;
    this.webhookSecret =
      config.get<string>("STRIPE_WEBHOOK_SECRET") || undefined;
  }

  get configured() {
    return this.client !== undefined;
  }

  /** Antes de crear el pedido: sin clave, no se puede cobrar. */
  assertConfigured() {
    if (!this.client) throw new ServiceUnavailableException(NOT_CONFIGURED);
  }

  createCheckoutSession(
    params: Stripe.Checkout.SessionCreateParams,
    idempotencyKey: string,
  ) {
    if (!this.client) throw new ServiceUnavailableException(NOT_CONFIGURED);
    return this.client.checkout.sessions.create(params, { idempotencyKey });
  }

  /** El evento, solo si la firma corresponde al secreto del webhook. */
  verifyEvent(rawBody: Buffer | undefined, signature: string | undefined) {
    if (!this.webhookSecret) {
      throw new ServiceUnavailableException(NOT_CONFIGURED);
    }
    if (!rawBody || !signature) {
      throw new BadRequestException("Falta la firma de Stripe.");
    }
    try {
      return Stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );
    } catch {
      throw new BadRequestException("La firma de Stripe no es válida.");
    }
  }
}
