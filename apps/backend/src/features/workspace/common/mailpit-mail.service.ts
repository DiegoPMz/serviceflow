import { render } from "@react-email/components";
import WorkspaceInvitationEmail from "@serviceflow/backend/shared/emails/workspace-invitation.email";
import nodemailer from "nodemailer";
import type {
	MailService,
	SendWorkspaceInvitationParams,
	SendWorkspaceResponse,
} from "./mail-service";

export interface MailpitMailServiceConfig {
	host: string;
	port: number;
	fromDomain: string;
	appName: string;
}

export const createMailpitMailService = ({
	host,
	port,
	fromDomain,
	appName,
}: MailpitMailServiceConfig): MailService => {
	const transporter = nodemailer.createTransport({
		host,
		port,
		secure: false,
	});

	return {
		sendWorkspaceInvitation: async (
			params: SendWorkspaceInvitationParams,
		): Promise<SendWorkspaceResponse> => {
			const html = await render(
				WorkspaceInvitationEmail({
					workspaceName: params.workspaceName,
					inviterEmail: params.inviterEmail,
					role: params.role,
					acceptUrl: params.acceptUrl,
					appName,
				}),
			);

			const info = await transporter.sendMail({
				from: fromDomain,
				to: params.to,
				subject: `Te han invitado a unirte a ${params.workspaceName}`,
				html,
			});

			return {
				emailId: info.messageId,
			};
		},

		cancelInvitationEmail: async (): Promise<void> => {
			// Mailpit/SMTP no permite cancelar correos ya enviados.
		},
	};
};
