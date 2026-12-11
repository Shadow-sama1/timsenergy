export const CALCULATOR_ASSUMPTIONS = {
  // Estimated share of current energy spend offset by a solar / backup system.
  propertyFactors: {
    home: 0.65,
    'small-business': 0.6,
    commercial: 0.55,
  },
  // Adjust savings for lighter or more intensive appliance use.
  usageFactors: {
    light: 0.85,
    typical: 1,
    heavy: 1.1,
  },
  // Rough system-cost proxy, expressed in months of the current energy spend.
  // Not an installer quote; update this based on real system pricing.
  systemCostMonths: {
    home: 24,
    'small-business': 30,
    commercial: 36,
  },
} as const;
