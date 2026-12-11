import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service.js";
import {
  type AuthRequest,
  type AuthUser,
  IS_PUBLIC,
} from "./auth.decorators.js";

export interface JwtPayload {
  sub: string;
}

/**
 * Guardia global: toda ruta exige sesión salvo las marcadas con @Public().
 * El panel es solo para administración (rol ADMIN). El usuario se vuelve a
 * leer de la base en cada petición, así uno borrado pierde el acceso al
 * instante.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.user = await this.userFromToken(request);
    if (!request.user) {
      throw new UnauthorizedException("Inicia sesión para continuar.");
    }
    return true;
  }

  private async userFromToken(
    request: AuthRequest,
  ): Promise<AuthUser | undefined> {
    const [scheme, token] = request.headers.authorization?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token) return undefined;

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException(
        "Tu sesión venció. Inicia sesión de nuevo.",
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });
    return user ?? undefined;
  }
}
