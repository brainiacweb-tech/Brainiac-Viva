/**
 * STUB: payments are not integrated yet.
 * `profiles.is_pro` is the only switch. It can be set by an admin (scripts/promote-user.mjs --pro).
 * When a payment provider is added (e.g. Paystack for Ghana cedis / mobile money), its webhook should
 * set is_pro here with the service role, and nowhere else.
 */
export const PRO_PRICE_LABEL = "Coming soon";
export const PRO_FEATURES = ["Unlimited mock defenses", "4x daily AI limits", "Priority panel during busy weeks"];
export const PAYMENTS_ENABLED = false;
