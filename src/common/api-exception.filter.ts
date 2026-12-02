import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

type ErrorWithCode = { code?: unknown };

function codigoDoErro(erro: unknown): string | undefined {
  if (typeof erro !== 'object' || erro === null || !('code' in erro)) return undefined;
  const code = (erro as ErrorWithCode).code;
  return typeof code === 'string' ? code : undefined;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(erro: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    if (erro instanceof HttpException) {
      return response.status(erro.getStatus()).json(erro.getResponse());
    }

    const codigo = codigoDoErro(erro);
    const errosPrisma: Record<string, { status: number; mensagem: string }> = {
      P1001: { status: 503, mensagem: 'Não foi possível conectar ao banco de dados. Tente novamente.' },
      P1002: { status: 503, mensagem: 'O banco de dados demorou para responder. Tente novamente.' },
      P2002: { status: 409, mensagem: 'Já existe um cadastro com esses dados.' },
      P2003: { status: 409, mensagem: 'Este registro está vinculado a outros dados e não pode ser removido.' },
      P2025: { status: 404, mensagem: 'Registro não encontrado.' },
      P2034: { status: 409, mensagem: 'A agenda foi alterada durante a operação. Atualize os horários e tente novamente.' },
    };
    const conhecido = codigo ? errosPrisma[codigo] : undefined;

    if (conhecido) {
      if (conhecido.status >= 500) {
        this.logger.error(`${codigo} em ${request.method} ${request.url}`);
      } else {
        this.logger.warn(`${codigo} em ${request.method} ${request.url}`);
      }
      return response.status(conhecido.status).json({
        statusCode: conhecido.status,
        message: conhecido.mensagem,
      });
    }

    const stack = erro instanceof Error ? erro.stack : undefined;
    this.logger.error(`Erro inesperado em ${request.method} ${request.url}`, stack);
    return response.status(500).json({
      statusCode: 500,
      message: 'Ocorreu um erro interno. Tente novamente.',
    });
  }
}
