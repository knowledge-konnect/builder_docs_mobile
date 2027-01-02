// The website's business types, in its order. A company uses one or more of them.
export const businessModels = ['contract_construction', 'property_development', 'civil_works_contract', 'material_supply'] as const;
export type BusinessModel = (typeof businessModels)[number];
