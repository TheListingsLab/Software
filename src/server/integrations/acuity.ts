import type {
  AppointmentSource,
  ContactSource,
  ExternalAppointment,
  ExternalContact,
} from "./types";

// TODO(phase-1+): implement against Acuity Scheduling API. Needs ACUITY_USER_ID + ACUITY_API_KEY.
export const acuityAppointments: AppointmentSource = {
  name: "acuity",
  async fetchSince(since: Date): Promise<ExternalAppointment[]> {
    void since;
    return [];
  },
};

export const acuityContacts: ContactSource = {
  name: "acuity",
  async fetchSince(since: Date): Promise<ExternalContact[]> {
    void since;
    return [];
  },
};
