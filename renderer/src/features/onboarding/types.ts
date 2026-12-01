export type BusinessType = 'Retail' | 'Wholesale' | 'Manufacturing' | 'Services' | 'E-commerce' | 'Other' | '';
export type TeamSize = 'Just me' | '2–10' | '11–50' | '51–200' | '200+' | '';
export type SalesMethod = 'In-store / POS' | 'Online' | 'Both (In-store + Online)' | 'B2B Sales' | '';

export interface OnboardingData {
  firstName: string;
  lastName: string;
  email: string;
  orgName: string;
  industry: string;
  country: string;
  taxId: string;
  baseCurrencyCode: string;
  timeZone: string;
  fiscalYearStartMonth: number;
  businessType: BusinessType;
  teamSize: TeamSize;
  modules: string[];
  salesMethod: SalesMethod;
  plan: 'starter' | 'growth' | 'enterprise' | '';
  billing: 'monthly' | 'annual';
  clerkOrgId?: string;
}
