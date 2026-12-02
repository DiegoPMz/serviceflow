import { Result, Updated } from "@serviceflow/backend/shared/result";
import { ulid } from "ulidx";
import type { ComponentType } from "../../device/common/device.model";
import { OrderErrors } from "./order.errors";

export const ORDER_STATUSES_ARRAY = [
	"pendiente",
	"entregada",
	"cancelada",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES_ARRAY)[number];

export const ORDER_SERVICE_TYPES_ARRAY = [
	"preventive_maintenance",
	"corrective_maintenance",
	"diagnostics",
	"installation",
	"other",
] as const;

export type OrderServiceType = (typeof ORDER_SERVICE_TYPES_ARRAY)[number];

type CreateOrderData = Omit<
	Order,
	| "id"
	| "createdAt"
	| "updatedAt"
	| "documentKey"
	| "attachDocumentKey"
	| "folio"
	| "_orderComponents"
	| "_status"
	| "orderComponents"
	| "status"
	| "addComponent"
	| "deliver"
	| "cancel"
> & { folio: Folio };

interface AddOrderComponent {
	deviceComponentId: string;
	name: string;
	quantity: number;
	partNumber: string;
	type: ComponentType;
}

export class Order {
	private constructor(
		public readonly id: string,
		public readonly clientId: string,
		public readonly clientContactId: string | null,
		public readonly deviceId: string,
		public readonly userId: string,
		public readonly workspaceId: string,

		public readonly observations: string,
		public readonly serviceType: OrderServiceType,
		public readonly folio: string,

		public readonly clientNameSnapshot: string,
		public readonly clientEmailSnapshot: string | null,
		public readonly clientPhoneSnapshot: string | null,
		public readonly clientLocationSnapshot: string,
		public readonly clientContactNameSnapshot: string | null,
		public readonly clientContactEmailSnapshot: string | null,
		public readonly clientContactPhoneSnapshot: string | null,
		public readonly deviceBrandSnapshot: string,
		public readonly deviceModelSnapshot: string,
		public readonly deviceSerialNumberSnapshot: string,

		private _orderComponents: OrderComponent[],

		public readonly createdAt: Date,
		public updatedAt: Date,
		public documentKey: string | null,
		public readonly userNameSnapshot: string,
		private _status: OrderStatus,
	) {}

	public attachDocumentKey(key: string): Result<Updated> {
		this.documentKey = key;
		return Updated.toResult();
	}

	get status(): OrderStatus {
		return this._status;
	}

	deliver(): Result<Updated> {
		if (this._status === "entregada") {
			return Result.failure(OrderErrors.ORDER_ALREADY_DELIVERED);
		}

		if (this._status === "cancelada") {
			return Result.failure(OrderErrors.ORDER_CANNOT_DELIVER_CANCELED);
		}

		this._status = "entregada";
		this.updatedAt = new Date();
		return Updated.toResult();
	}

	cancel(): Result<Updated> {
		if (this._status === "cancelada") {
			return Result.failure(OrderErrors.ORDER_ALREADY_CANCELED);
		}

		if (this._status === "entregada") {
			return Result.failure(OrderErrors.ORDER_CANNOT_CANCEL_DELIVERED);
		}

		this._status = "cancelada";
		this.updatedAt = new Date();
		return Updated.toResult();
	}

	get orderComponents(): readonly OrderComponent[] {
		return structuredClone(this._orderComponents);
	}

	addComponent(data: AddOrderComponent): Result<Updated> {
		const addComponentResult = OrderComponent.create({
			deviceComponentId: data.deviceComponentId,
			name: data.name,
			quantity: data.quantity,
			partNumber: data.partNumber,
			type: data.type,
			orderId: this.id,
		});

		if (addComponentResult.isFailure) {
			return Result.failure(addComponentResult.error);
		}

		this._orderComponents.push(addComponentResult.value);
		return Updated.toResult();
	}

	static create(data: CreateOrderData): Result<Order> {
		if (!data.clientId || data.clientId.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_CLIENT_ID_REQUIRED);
		}

		if (
			data.clientContactId !== null &&
			(!data.clientContactNameSnapshot ||
				data.clientContactNameSnapshot.trim().length < 1)
		) {
			return Result.failure(
				OrderErrors.ORDER_CLIENT_CONTACT_NAME_SNAPSHOT_REQUIRED,
			);
		}

		if (!data.observations || data.observations.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_ISSUE_OBSERVATION_REQUIRED);
		}

		if (data.observations.trim().length > 1000) {
			return Result.failure(OrderErrors.ORDER_ISSUE_OBSERVATION_TOO_LONG);
		}

		if (!ORDER_SERVICE_TYPES_ARRAY.includes(data.serviceType)) {
			return Result.failure(OrderErrors.ORDER_SERVICE_TYPE_REQUIRED);
		}

		if (!data.workspaceId || data.workspaceId.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_WORKSPACE_ID_REQUIRED);
		}

		if (!data.userId || data.userId.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_USER_ID_REQUIRED);
		}

		if (!(data.folio instanceof Folio) || data.folio.value.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_FOLIO_INVALID);
		}

		if (!data.userNameSnapshot || data.userNameSnapshot.trim().length < 1) {
			return Result.failure(OrderErrors.ORDER_USER_NAME_SNAPSHOT_REQUIRED);
		}

		const now = new Date();
		return Result.success(
			new Order(
				ulid(),
				data.clientId,
				data.clientContactId,
				data.deviceId,
				data.userId,
				data.workspaceId,
				data.observations,
				data.serviceType,
				data.folio.value,
				data.clientNameSnapshot,
				data.clientEmailSnapshot,
				data.clientPhoneSnapshot,
				data.clientLocationSnapshot,
				data.clientContactNameSnapshot,
				data.clientContactEmailSnapshot,
				data.clientContactPhoneSnapshot,
				data.deviceBrandSnapshot,
				data.deviceModelSnapshot,
				data.deviceSerialNumberSnapshot,
				[],
				now,
				now,
				null,
				data.userNameSnapshot,
				"pendiente",
			),
		);
	}

	static reconstitute(entity: OrderReconstitute): Order {
		return new Order(
			entity.id,
			entity.clientId,
			entity.clientContactId,
			entity.deviceId,
			entity.userId,
			entity.workspaceId,
			entity.observations,
			entity.serviceType,
			entity.folio,
			entity.clientNameSnapshot,
			entity.clientEmailSnapshot,
			entity.clientPhoneSnapshot,
			entity.clientLocationSnapshot,
			entity.clientContactNameSnapshot,
			entity.clientContactEmailSnapshot,
			entity.clientContactPhoneSnapshot,
			entity.deviceBrandSnapshot,
			entity.deviceModelSnapshot,
			entity.deviceSerialNumberSnapshot,
			entity.orderComponents,
			entity.createdAt,
			entity.updatedAt,
			entity.documentKey,
			entity.userNameSnapshot,
			entity.status,
		);
	}
}

interface OrderReconstitute {
	id: string;
	clientId: string;
	clientContactId: string | null;
	deviceId: string;
	userId: string;
	workspaceId: string;
	observations: string;
	serviceType: OrderServiceType;
	folio: string;
	clientNameSnapshot: string;
	clientEmailSnapshot: string | null;
	clientPhoneSnapshot: string | null;
	clientLocationSnapshot: string;
	clientContactNameSnapshot: string | null;
	clientContactEmailSnapshot: string | null;
	clientContactPhoneSnapshot: string | null;
	deviceBrandSnapshot: string;
	deviceModelSnapshot: string;
	deviceSerialNumberSnapshot: string;
	orderComponents: OrderComponent[];
	createdAt: Date;
	updatedAt: Date;
	documentKey: string | null;
	userNameSnapshot: string;
	status: OrderStatus;
}

export class Folio {
	private constructor(public readonly value: string) {}

	static create(data: {
		workspaceOrderCount: number;
		workspacePrefix: string;
	}): Result<Folio> {
		if (Number.isNaN(data.workspaceOrderCount)) {
			return Result.failure(OrderErrors.FOLIO_WORKSPACE_ORDER_COUNT_NAN);
		}

		if (data.workspaceOrderCount < 0) {
			return Result.failure(OrderErrors.FOLIO_WORKSPACE_ORDER_COUNT_NEGATIVE);
		}

		if (data.workspacePrefix.trim().length < 1) {
			return Result.failure(OrderErrors.FOLIO_WORKSPACE_PREFIX_REQUIRED);
		}

		return Result.success(
			new this(data.workspacePrefix + (data.workspaceOrderCount + 1)),
		);
	}
}

interface CreateOrderComponent {
	deviceComponentId: string;
	name: string;
	quantity: number;
	partNumber: string;
	type: ComponentType;
	orderId: string;
}

class OrderComponent {
	private constructor(
		public readonly id: string,
		public readonly orderId: string,
		public readonly deviceComponentId: string,
		public readonly quantity: number,
		public readonly componentNameSnapshot: string,
		public readonly partNumberSnapshot: string,
		public readonly type: ComponentType,
		public readonly createdAt: Date,
	) {}

	static create(data: CreateOrderComponent): Result<OrderComponent> {
		if (!data.deviceComponentId.trim()) {
			return Result.failure(
				OrderErrors.ORDER_COMPONENT_DEVICE_COMPONENT_ID_REQUIRED,
			);
		}

		if (!data.name.trim()) {
			return Result.failure(OrderErrors.ORDER_COMPONENT_NAME_REQUIRED);
		}

		if (!Number.isInteger(data.quantity) || data.quantity <= 0) {
			return Result.failure(OrderErrors.ORDER_COMPONENT_QUANTITY_INVALID);
		}

		return Result.success(
			new OrderComponent(
				ulid(),
				data.orderId,
				data.deviceComponentId,
				data.quantity,
				data.name,
				data.partNumber,
				data.type,
				new Date(),
			),
		);
	}
}

export type OrderComponentType = OrderComponent;
