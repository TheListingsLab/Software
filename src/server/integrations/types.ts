/**
 * Typed adapter interfaces. Implementations are stubbed in Phase 1 — credentials
 * and concrete implementations land alongside the credentials.
 */

export type ExternalContact = {
  externalId: string;
  email: string | null;
  phone: string | null;
  firstName: string | null;
  lastName: string | null;
  source: string | null;
  raw: unknown;
};

export type ExternalAppointment = {
  externalId: string;
  externalContactId: string | null;
  scheduledAt: Date;
  durationMinutes: number | null;
  type: string | null;
  raw: unknown;
};

export type ExternalPayment = {
  externalId: string;
  externalCustomerId: string | null;
  amountCents: number;
  currency: string;
  occurredAt: Date;
  status: "succeeded" | "refunded" | "failed" | "pending";
  description: string | null;
  raw: unknown;
};

export interface ContactSource {
  name: string;
  fetchSince(since: Date): Promise<ExternalContact[]>;
}

export interface AppointmentSource {
  name: string;
  fetchSince(since: Date): Promise<ExternalAppointment[]>;
}

export interface PaymentSource {
  name: string;
  fetchSince(since: Date): Promise<ExternalPayment[]>;
}
