import type { ContactSource, ExternalContact } from "./types";

// TODO(phase-1+): implement against GoHighLevel API. Needs GHL_API_KEY + location ID.
export const ghlContacts: ContactSource = {
  name: "ghl",
  async fetchSince(since: Date): Promise<ExternalContact[]> {
    void since;
    return [];
  },
};
