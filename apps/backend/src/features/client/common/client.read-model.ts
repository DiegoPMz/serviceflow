export interface ClientReadModel {
	id: string;
	name: string;
	email: string | null;
	phoneNumber: string | null;
	location: string;
	ordersCount: number;
	lastOrder: string | null;
}
