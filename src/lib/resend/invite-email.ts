import { getResendClient, INVITE_EMAIL_FROM } from "./client";

const roleLabels = { admin: "Admin", membro: "Membro" } as const;

export async function sendInviteEmail({
  to,
  workspaceName,
  inviterName,
  role,
  acceptUrl,
}: {
  to: string;
  workspaceName: string;
  inviterName: string;
  role: "admin" | "membro";
  acceptUrl: string;
}) {
  const resend = getResendClient();

  await resend.emails.send({
    from: INVITE_EMAIL_FROM,
    to,
    subject: `${inviterName} convidou você para o workspace ${workspaceName} no PipeFlow CRM`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
        <h2 style="margin-bottom: 8px;">Você foi convidado para o PipeFlow CRM</h2>
        <p style="color: #444; line-height: 1.5;">
          <strong>${inviterName}</strong> convidou você para participar do
          workspace <strong>${workspaceName}</strong> como
          <strong>${roleLabels[role]}</strong>.
        </p>
        <p style="margin: 24px 0;">
          <a href="${acceptUrl}"
             style="background: #111827; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 600;">
            Aceitar convite
          </a>
        </p>
        <p style="color: #888; font-size: 13px; line-height: 1.5;">
          Este convite expira em 7 dias. Se você não esperava este e-mail,
          pode ignorá-lo com segurança.
        </p>
      </div>
    `,
  });
}
