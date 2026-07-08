import { FastifyInstance, FastifyRequest } from 'fastify';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { registerSchema, loginSchema, refreshSchema } from './auth.schema';

interface LoginBody { email: string; password: string }

export default async function authRoutes(fastify: FastifyInstance) {
  const authService = new AuthService(fastify.prisma, fastify);
  const controller = new AuthController(authService);

  fastify.post(
    '/login',
    {
      schema: loginSchema,
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '15 minutes',
          // Combina IP + email para que el límite sea por "intento contra esta cuenta
          // desde esta IP", no solo por IP (evita bloquear una oficina/NAT compartida
          // que intenta loguear cuentas DISTINTAS legítimamente).
          keyGenerator: (request: FastifyRequest) => {
            const body = request.body as LoginBody;
            const email = body?.email?.toLowerCase() ?? 'unknown';
            return `${request.ip}:${email}`;
          },
          errorResponseBuilder: () => ({
            statusCode: 429,
            error: 'Demasiados intentos',
            message: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos.',
          }),
        },
      },
    },
    controller.login
  );

  fastify.post(
    '/register',
    {
      schema: registerSchema,
      config: {
        rateLimit: {
          max: 3,
          timeWindow: '1 hour',
          keyGenerator: (request: FastifyRequest) => request.ip,
          errorResponseBuilder: () => ({
            statusCode: 429,
            error: 'Demasiados intentos',
            message: 'Demasiadas cuentas creadas desde esta red. Intenta más tarde.',
          }),
        },
      },
    },
    controller.register
  );

  fastify.post(
    '/refresh',
    {
      schema: refreshSchema,
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '15 minutes',
          keyGenerator: (request: FastifyRequest) => request.ip,
        },
      },
    },
    controller.refresh
  );

  fastify.post('/logout', { schema: refreshSchema }, controller.logout);
}