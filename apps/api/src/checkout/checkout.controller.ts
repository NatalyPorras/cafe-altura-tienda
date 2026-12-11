import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  type RawBodyRequest,
  Req,
} from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import type { z } from "zod";
import { Public } from "../auth/auth.decorators.js";
import { idParam } from "../catalog/catalog.schemas.js";
import {
  type CheckoutInput,
  checkoutSchema,
  confirmationQuery,
} from "./checkout.schemas.js";
import { CheckoutService } from "./checkout.service.js";
import { StripeService } from "./stripe.service.js";
import { StripeWebhookService } from "./stripe-webhook.service.js";

@Public()
@Controller()
export class CheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly stripe: StripeService,
    private readonly webhook: StripeWebhookService,
  ) {}

  /** Crea el pedido y devuelve la dirección del pago en Stripe. */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("checkout")
  create(@Body({ schema: checkoutSchema }) body: CheckoutInput) {
    return this.checkout.create(body);
  }

  /** La página de confirmación al volver de Stripe. */
  @Get("checkout/orders/:id")
  confirmation(
    @Param("id", { schema: idParam }) id: string,
    @Query({ schema: confirmationQuery })
    query: z.output<typeof confirmationQuery>,
  ) {
    return this.checkout.confirmation(id, query.session_id);
  }

  /**
   * Avisos de Stripe. La firma se verifica con el cuerpo tal como llegó, por
   * eso la app se crea con rawBody: true.
   */
  @SkipThrottle()
  @Post("webhooks/stripe")
  @HttpCode(200)
  async stripeWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers("stripe-signature") signature?: string,
  ) {
    const event = this.stripe.verifyEvent(request.rawBody, signature);
    return { received: true, result: await this.webhook.handle(event) };
  }
}
