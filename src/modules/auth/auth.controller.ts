import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from './auth.service';

interface RegisterBody { email: string; password: string; name?: string }
interface LoginBody { email: string; password: string }
interface RefreshBody { refreshToken: string }

const ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  EMAIL_ALREADY_EXISTS: { status: 409, message: 'Este email ya está registrado' },
  INVALID_CREDENTIALS: { status: 401, message: 'Email o contraseña incorrectos' },
  INVALID_REFRESH_TOKEN: { status: 401, message: 'Sesión expirada, inicia sesión nuevamente' },
};

export class AuthController {
  constructor(private authService: AuthService) {}

  private handleError(err: unknown, reply: FastifyReply) {
    if (err instanceof Error && ERROR_MESSAGES[err.message]) {
      const { status, message } = ERROR_MESSAGES[err.message];
      return reply.code(status).send({ error: message });
    }
    throw err;
  }

  register = async (request: FastifyRequest<{ Body: RegisterBody }>, reply: FastifyReply) => {
    try {
      const { email, password, name } = request.body;
      const result = await this.authService.register(email, password, name);
      return reply.code(201).send(result);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  login = async (request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) => {
    try {
      const { email, password } = request.body;
      const result = await this.authService.login(email, password);
      return reply.code(200).send(result);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  refresh = async (request: FastifyRequest<{ Body: RefreshBody }>, reply: FastifyReply) => {
    try {
      const result = await this.authService.refresh(request.body.refreshToken);
      return reply.code(200).send(result);
    } catch (err) {
      return this.handleError(err, reply);
    }
  };

  logout = async (request: FastifyRequest<{ Body: RefreshBody }>, reply: FastifyReply) => {
    await this.authService.logout(request.body.refreshToken);
    return reply.code(204).send();
  };
}
