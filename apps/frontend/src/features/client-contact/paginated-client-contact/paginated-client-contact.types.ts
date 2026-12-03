import type { Treaty } from "@elysia/eden/treaty2";
import type { Eden } from "@/shared/http/client";

type WorkspaceClientsApi = ReturnType<Eden["v1"]["workspaces"]>["clients"];
type ClientContactsApi = ReturnType<WorkspaceClientsApi>["contacts"];

export type PaginatedClientContacts = Treaty.Data<ClientContactsApi["get"]>;

/** Elemento del listado paginado de contactos de un cliente. */
export type ClientContactListItem = PaginatedClientContacts["items"][number];
