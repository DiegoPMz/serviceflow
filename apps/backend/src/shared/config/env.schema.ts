import { type Static, Type } from "@sinclair/typebox";

export const envSchema = Type.Object({
	APP_PORT: Type.Number(),
	TURSO_CONNECTION_URL: Type.String({ minLength: 1 }),
	TURSO_AUTH_TOKEN: Type.String({ minLength: 1 }),
	R2_ENDPOINT: Type.String({ minLength: 1 }),
	R2_ACCESS_KEY_ID: Type.String({ minLength: 1 }),
	R2_SECRET_ACCESS_KEY: Type.String({ minLength: 1 }),
	R2_PUBLIC_BUCKET_NAME: Type.String({ minLength: 1 }),
	R2_PRIVATE_BUCKET_NAME: Type.String({ minLength: 1 }),
	R2_PUBLIC_DOMAIN: Type.String({ minLength: 1 }),
	CLERK_SECRET_KEY: Type.String({ minLength: 1 }),
	CLERK_JWKS_URL: Type.String({ minLength: 1 }),
	CLERK_ISSUER: Type.String({ minLength: 1 }),
	RESEND_API_KEY: Type.String({ minLength: 1 }),
	RESEND_FROM_DOMAIN: Type.String({ minLength: 1 }),
	MAIL_PROVIDER: Type.Optional(
		Type.Union([Type.Literal("resend"), Type.Literal("mailpit")]),
	),
	SMTP_HOST: Type.Optional(Type.String({ minLength: 1 })),
	SMTP_PORT: Type.Optional(Type.Number()),
	FRONTEND_URL: Type.String({ minLength: 1 }),
	FRONTEND_INVITATION_CALLBACK_PATH: Type.String({ minLength: 1 }),
});

export type Env = Static<typeof envSchema>;
