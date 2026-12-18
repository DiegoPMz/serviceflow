import { createHash } from "node:crypto";
import { nanoid } from "nanoid";

const INVITATION_TOKEN_LENGTH = 21;

export const generateWorkspaceInvitationToken = (): string =>
	nanoid(INVITATION_TOKEN_LENGTH);

export const hashWorkspaceInvitationToken = (token: string): string =>
	createHash("sha256").update(token).digest("hex");
