import type { PaymentSource, ExternalPayment } from "./types";

// TODO(phase-2): implement against Stripe API. Needs STRIPE_SECRET_KEY.
export const stripeSource: PaymentSource = {
  name: "stripe",
  async fetchSince(since: Date): Promise<ExternalPayment[]> {
    void since;
    return [];
  },
};
