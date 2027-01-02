// The same rules as the website (src/lib/billGst.ts there)
export type GstChoice = '0' | '5' | '18' | 'other';

// The GST inside an amount that has it already: 180 in a bill of 1,180 at 18%
export const gstInside = (amount: number, rate: number) => Math.round(((amount * rate) / (100 + rate) + Number.EPSILON) * 100) / 100;

// The choice that a saved bill opens with
export const gstChoiceOf = (amount: number, gst: number): GstChoice => (!gst ? '0' : gst === gstInside(amount, 5) ? '5' : gst === gstInside(amount, 18) ? '18' : 'other');

export const gstOf = (form: { amount: number | null; gst: GstChoice; gstTyped: number | null }) => (form.gst === 'other' ? (form.gstTyped ?? 0) : gstInside(form.amount ?? 0, Number(form.gst)));
