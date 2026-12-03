export type ClientDirectoryItemData = {
	id: string;
	name: string;
	email: string | null;
	phone: string | null;
	address: string;
	ordersCount: number;
	lastOrder: string | null;
};
