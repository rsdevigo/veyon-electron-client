import { VeyonApiError, VeyonErrorCode } from '@veyon/api-client';

export function formatApiError(err: unknown): string {
  if (err instanceof VeyonApiError) {
    switch (err.veyonErrorCode) {
      case VeyonErrorCode.ConnectionLimitReached:
        return 'Limite de conexões atingido no servidor (código 7).';
      case VeyonErrorCode.ConnectionTimedOut:
        return 'A conexão com o host expirou (código 8).';
      case VeyonErrorCode.FramebufferNotAvailable:
        return 'Framebuffer indisponível neste momento (código 10).';
      case VeyonErrorCode.FramebufferEncodingError:
        return 'Falha ao codificar imagem de framebuffer (código 11).';
      default:
        return err.message || `Erro da API Veyon (código ${String(err.code)}).`;
    }
  }
  if (err instanceof Error) return err.message;
  return 'Erro desconhecido';
}
