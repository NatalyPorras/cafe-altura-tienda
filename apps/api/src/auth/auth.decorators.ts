import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from "@nestjs/common";
import type { Request } from "express";
import type { Role } from "../generated/prisma/client.js";

/** Quién hizo la petición, si mandó un token válido. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type AuthRequest = Request & { user?: AuthUser };

export const IS_PUBLIC = "isPublic";

/** La ruta no exige iniciar sesión: la tienda y el webhook de Stripe. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** El usuario de la petición (undefined en rutas públicas). */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
