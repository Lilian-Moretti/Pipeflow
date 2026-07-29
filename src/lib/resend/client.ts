import { Resend } from "resend";

// Lazy: evita quebrar o build/testes quando RESEND_API_KEY ainda não está
// configurada (ex.: ambiente local sem o convite testado de ponta a ponta).
let resendClient: Resend | null = null;

export function getResendClient(): Resend {
  if (!resendClient) {
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return resendClient;
}

// Sem domínio próprio verificado no Resend, só o sandbox onboarding@resend.dev
// funciona (e só entrega para o e-mail da conta Resend). Assim que um domínio
// for verificado, defina RESEND_INVITE_FROM com um remetente desse domínio.
export const INVITE_EMAIL_FROM =
  process.env.RESEND_INVITE_FROM ?? "PipeFlow CRM <onboarding@resend.dev>";
