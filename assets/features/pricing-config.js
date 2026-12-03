/* Shared provisional reference schedule from pricing.html. Confirm before publishing as approved fees. */
window.HitPricingConfig = {
  "status": "provisional",
  "currency": "KES",
  "commission": {
    "min": 6,
    "max": 10
  },
  "organisers": {
    "Karibu": {
      "event": 0,
      "year": 0
    },
    "Tulia": {
      "event": 5000,
      "year": 20000
    },
    "Kukaa": {
      "event": 20000,
      "year": 100000
    }
  }
};
window.HitPricingConfig.commissionLabel = `${window.HitPricingConfig.commission.min}–${window.HitPricingConfig.commission.max}%`;
