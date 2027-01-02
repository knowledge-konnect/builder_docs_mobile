// The lists a quotation is filled from. Same as the website, server/src/shared/constants.ts, so both can show what the other saved.
export const sectionNames = ['Preliminaries & Site Setup', 'Earthwork & Excavation', 'Foundation', 'PCC Works', 'RCC / Structural Works', 'Reinforcement Steel', 'Masonry', 'Plastering', 'Flooring & Tiling', 'Doors & Windows', 'Plumbing', 'Sanitary Works', 'Electrical Works', 'Painting', 'Miscellaneous Works'];
export const units = ['Sq.ft', 'Sq.m', 'Rft', 'Nos', 'kg', 'Bag', 'Litre', 'LS / Lump Sum', 'Job'];
// An invoice also has "nos", which the website writes for a whole amount
export const invoiceUnits = ['nos', ...units.filter((one) => one !== 'Nos')];
export const gstRates = [0, 1, 5, 18, 40];
export const included = ['Site setup', 'Excavation', 'Foundation work', 'RCC structural work', 'Masonry', 'Plastering', 'Flooring', 'Plumbing', 'Electrical', 'Sanitary installation', 'Painting', 'Site cleaning', 'Construction labour', 'Construction materials'];
export const excluded = ['Building approval charges', 'Government fees', 'Electricity connection charges', 'Water connection charges', 'Borewell', 'Soil testing', 'Lift / Elevator', 'Compound wall', 'Gate', 'Landscaping', 'Interior furniture', 'Modular kitchen', 'Air conditioning', 'Registration / documentation charges', 'Rock excavation'];
export const floorNames = ['Ground Floor Only', 'G+1', 'G+2', 'G+3', 'G+4', 'G+5'];
export const areaUnits = ['Sq.ft', 'Sq.m', 'Sq.yd'];

// The house details and materials, as the website asks them. One without options is typed.
export const materials = [
  {
    key: 'structure',
    fields: [
      { key: 'structureType', options: ['RCC Framed Structure', 'Load-Bearing Structure', 'Steel Structure', 'Composite Structure'] },
      { key: 'foundationType', options: ['Isolated Footing', 'Raft Foundation', 'Pile Foundation', 'Strip Footing', 'Combined Footing'] },
      { key: 'floorsPlanned' },
      { key: 'plotSize' },
    ],
  },
  {
    key: 'cement',
    fields: [
      { key: 'cementBrand', options: ['UltraTech Cement', 'ACC Cement', 'Ambuja Cement', 'Birla Cement', 'Shree Cement', 'Dalmia Cement', 'Ramco Cement'] },
      { key: 'concreteMix', options: ['M20', 'M25', 'M30', 'M35', 'M40'] },
      { key: 'steelBrand', options: ['Tata Tiscon', 'Tata Steel', 'JSW Neosteel', 'SAIL (Steel Authority of India)', 'Jindal Panther', 'Kamdhenu', 'Vizag Steel'] },
      { key: 'steelGrade', options: ['Fe 415', 'Fe 500', 'Fe 500D', 'Fe 550', 'Fe 600'] },
    ],
  },
  {
    key: 'floors',
    fields: [
      { key: 'flooringType', options: ['Vitrified Tiles', 'Marble', 'Granite', 'Ceramic Tiles', 'Wooden Flooring', 'Cement Flooring'] },
      { key: 'flooringBrand', options: ['Kajaria', 'Somany', 'Asian Granito', 'Nitco', 'Johnson Tiles', 'Rak Ceramics'] },
      { key: 'wallFinish', options: ['Cement Plaster', 'POP (Plaster of Paris)', 'Gypsum Plaster', 'Texture Finish', 'Wall Putty + Paint'] },
      { key: 'paintBrand', options: ['Asian Paints', 'Berger Paints', 'Nerolac Paints', 'Dulux Paints', 'Birla White'] },
      { key: 'paintType', options: ['Emulsion', 'Distemper', 'Enamel', 'Premium Emulsion', 'Luster Paint'] },
    ],
  },
  {
    key: 'doors',
    fields: [
      { key: 'doorsType', options: ['Teak Wood Door', 'Flush Door', 'PVC Door', 'Membrane Door', 'Engineered Door'] },
      { key: 'windowsType', options: ['Aluminium Sliding', 'UPVC Sliding', 'Casement Window', 'Wooden Window', 'French Window'] },
    ],
  },
  {
    key: 'electric',
    fields: [
      { key: 'wiringBrand', options: ['Havells', 'Polycab', 'Finolex', 'Anchor', 'V-Guard'] },
      { key: 'switchesBrand', options: ['Anchor Roma', 'Legrand', 'Schneider Electric', 'Havells', 'GM Modular'] },
      { key: 'plumbingPipes', options: ['Supreme Pipes', 'Astral Pipes', 'Prince Pipes', 'Finolex Pipes', 'Ashirvad Pipes'] },
      { key: 'sanitaryBrand', options: ['Jaquar', 'Cera', 'Kohler', 'Hindware', 'Parryware', 'TOTO'] },
    ],
  },
] as const satisfies { key: string; fields: { key: string; options?: readonly string[] }[] }[];
export type Material = (typeof materials)[number]['fields'][number]['key'];
