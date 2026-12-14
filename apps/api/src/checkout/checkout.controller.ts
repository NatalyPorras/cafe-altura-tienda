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
import { DemoPaymentService } from "./demo-payment.service.js";
import { StripeService } from "./stripe.service.js";
import { StripeWebhookService } from "./stripe-webhook.service.js";

@Public()
@Controller()
export class CheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly demo: DemoPaymentService,
    private readonly stripe: StripeService,
    private readonly webhook: StripeWebhookService,
  ) {}

  /** Qué pago está activo: Stripe, el de demostración o ninguno. */
  @SkipThrottle()
  @Get("checkout/mode")
  mode() {
    return { mode: this.checkout.mode() };
  }

  /** Crea el pedido y devuelve la dirección del pago. */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("checkout")
  create(@Body({ schema: checkoutSchema }) body: CheckoutInput) {
    return this.checkout.create(body);
  }

  /** La página de confirmación al volver del pago. */
  @Get("checkout/orders/:id")
  confirmation(
    @Param("id", { schema: idParam }) id: string,
    @Query({ schema: confirmationQuery })
    query: z.output<typeof confirmationQuery>,
  ) {
    return this.checkout.confirmation(id, query.session_id);
  }

  /** Confirma un pago de demostración: no hay tarjeta ni se cobra nada. */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("checkout/orders/:id/demo-payment")
  @HttpCode(200)
  payDemo(
    @Param("id", { schema: idParam }) id: string,
    @Body({ schema: confirmationQuery })
    body: z.output<typeof confirmationQuery>,
  ) {
    return this.demo.pay(id, body.session_id);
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
