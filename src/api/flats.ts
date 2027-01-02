import { ApiError, get, post, put, remove, saveMoney } from '@/api/client';
import { getCompany } from '@/api/company';
import type { PaidBy } from '@/api/money';
import { getBillingId, getCustomers, getPerson, type Person, phoneOf } from '@/api/people';
import { getProjects } from '@/api/projects';
import { changes } from '@/changes';
import { today } from '@/dates';
import { text } from '@/en';
import { floorName } from '@/floors';
import { newId } from '@/newId';

export type FlatState = 'available' | 'allocated' | 'booked';
export type Share = 'builder' | 'landowner';
export type Flat = { id: string; number: string; floor: number | null; block: string; share: Share; state: FlatState };
type FlatRow = { id: string; flat_no: string; floor: number | null; block_tower: string | null; share_type: Share; status: FlatState };

// GET /api/projects/{id}/units
export const getFlats = async (projectId: string) =>
  (await get<{ units: FlatRow[] }>(`/projects/${projectId}/units`)).units
    .map((row): Flat => ({ id: row.id, number: row.flat_no, floor: row.floor, block: row.block_tower ?? '', share: row.share_type, state: row.status }))
    .sort((a, b) => a.block.localeCompare(b.block) || (a.floor ?? 0) - (b.floor ?? 0) || a.number.localeCompare(b.number, undefined, { numeric: true }));

// numbers has one flat, or more of the same floor with commas
export type FlatForm = { numbers: string; floor: string; block: string; share: Share; state: 'available' | 'allocated' };
export const numbersOf = (typed: string) => [...new Set(typed.split(',').map((one) => one.trim()).filter(Boolean))];

const toFlatBody = (form: FlatForm, flatNo: string) => ({ flatNo, floor: form.floor === '' ? null : Number(form.floor), blockTower: form.block.trim() || null, shareType: form.share, status: form.share === 'landowner' ? 'allocated' : form.state });

// POST /api/projects/{id}/units, one after the other. saved is told after each, so a second try does not add it again.
export async function addFlats(projectId: string, form: FlatForm, saved: (number: string) => void) {
  for (const number of numbersOf(form.numbers)) {
    try {
      await post<void>(`/projects/${projectId}/units`, toFlatBody(form, number));
    } catch (error) {
      throw error instanceof ApiError && error.message ? new ApiError(text.flats.failedAt(number, error.message), error.status) : error;
    }
    saved(number);
  }
}

// PUT /api/projects/{id}/units/{unitId}, with what was changed. The API says no for a flat that is booked.
export const changeFlat = (projectId: string, id: string, before: FlatForm, now: FlatForm) => put<void>(`/projects/${projectId}/units/${id}`, changes(toFlatBody(before, before.numbers.trim()), toFlatBody(now, now.numbers.trim())));
export const removeFlat = (projectId: string, id: string) => remove(`/projects/${projectId}/units/${id}`);

export type BookingState = 'Draft' | 'Confirmed' | 'Completed' | 'Cancelled';
export type Part = { stage: string; amount: number; dueOn: string; state: string };
type BookingRow = {
  id: string;
  document_number: string | null;
  quotation_date: string | null;
  customer_id: string | null;
  project_id: string | null;
  project_name: string | null;
  builtup_area: number | null;
  grand_total: number | null;
  customers: { name: string; mobile: string | null; address: string | null } | null;
  projects: { name: string } | null;
  booking_receipt_details: Details | Details[] | null;
  payment_schedules: { stage_name: string | null; amount: number | null; due_date: string | null; status: string | null; display_order: number | null }[] | null;
  document_terms: { description: string | null; display_order: number | null }[] | null;
};
type Details = {
  booking_id: string | null;
  project_unit_id: string | null;
  booking_status: BookingState | null;
  flat_no: string | null;
  floor: string | null;
  block_tower: string | null;
  rate_per_sqft: number | null;
  buyer_pan_aadhar: string | null;
  agreement_value: number | null;
  balance_due: number | null;
  payment_mode: string | null;
  due_date: string | null;
};

export type Booking = {
  id: string;
  number: string;
  state: BookingState;
  date: string;
  projectId: string;
  project: string;
  customerId: string;
  buyer: string;
  phone: string;
  address: string;
  flatId: string;
  flat: string;
  floor: string;
  block: string;
  area: number;
  rate: number;
  value: number;
  parts: Part[];
  pan: string;
  bookingId: string;
  terms: string[];
  kept: { balanceDue: number | null; paymentMode: string | null; dueDate: string | null }; // on the website's form only, sent back as they are
};

const inOrder = <T extends { display_order: number | null }>(rows: T[] | null) => [...(rows ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
export const priceOf = (area: number, rate: number) => Math.round(area * rate * 100) / 100;

function toBooking(row: BookingRow): Booking {
  const more = [row.booking_receipt_details].flat()[0] ?? undefined;
  const area = Number(row.builtup_area ?? 0);
  const rate = Number(more?.rate_per_sqft ?? 0);
  return {
    id: row.id,
    number: row.document_number ?? '',
    state: more?.booking_status ?? 'Draft',
    date: row.quotation_date?.slice(0, 10) ?? '',
    projectId: row.project_id ?? '',
    project: row.projects?.name ?? row.project_name ?? '',
    customerId: row.customer_id ?? '',
    buyer: row.customers?.name ?? '',
    phone: phoneOf(row.customers?.mobile),
    address: row.customers?.address ?? '',
    flatId: more?.project_unit_id ?? '',
    flat: more?.flat_no ?? '',
    floor: more?.floor ?? '',
    block: more?.block_tower ?? '',
    area,
    rate,
    value: Number(more?.agreement_value ?? row.grand_total ?? 0) || priceOf(area, rate),
    parts: inOrder(row.payment_schedules).map((one) => ({ stage: one.stage_name ?? '', amount: Number(one.amount ?? 0), dueOn: one.due_date?.slice(0, 10) ?? '', state: one.status ?? 'Pending' })),
    pan: more?.buyer_pan_aadhar ?? '',
    bookingId: more?.booking_id ?? '',
    terms: inOrder(row.document_terms).map((one) => one.description ?? ''),
    kept: { balanceDue: more?.balance_due ?? null, paymentMode: more?.payment_mode ?? null, dueDate: more?.due_date ?? null },
  };
}

// GET /api/flat-billings, the last changed first
export const getBookings = async (projectId?: string) => (await get<{ flatBillings: BookingRow[] }>(`/flat-billings${projectId ? `?projectId=${projectId}` : ''}`)).flatBillings.map(toBooking);
export const getBooking = async (id: string) => toBooking((await get<{ flatBilling: BookingRow }>(`/flat-billings/${id}`)).flatBilling);

// Who can pay for a flat
export const getBuyers = async () => (await getBookings()).filter((one) => one.state !== 'Cancelled').map(({ customerId, projectId, flat }) => ({ customerId, projectId, flat }));

// A booking's page, with the money of this buyer for this project. A payment is not for one flat, so flats tells how many this buyer has.
export async function getBookingPage(id: string) {
  const [booking, { receipts }] = await Promise.all([getBooking(id), get<{ receipts: { projectId: string | null; customerId: string | null; amount: number; voidedAt: string | null }[] }>('/receipts')]);
  const flats = (await getBuyers()).filter((one) => one.customerId === booking.customerId && one.projectId === booking.projectId).length;
  return { booking, flats, received: receipts.filter((one) => !one.voidedAt && one.projectId === booking.projectId && one.customerId === booking.customerId).reduce((sum, one) => sum + one.amount, 0) };
}

export async function getFlatsPage(projectId: string) {
  const [flats, bookings] = await Promise.all([getFlats(projectId), getBookings(projectId)]);
  const live = bookings.filter((one) => one.state !== 'Cancelled');
  // The confirmed buyer, or else the first draft
  return flats.map((flat) => ({ ...flat, booking: live.find((one) => one.flatId === flat.id && one.state !== 'Draft') ?? live.find((one) => one.flatId === flat.id) }));
}

// buyerId is a contact. It is empty for a saved booking, because its buyer stays the same. advance is what the buyer pays now, only for a new booking.
export type BookingForm = { projectId: string; flatId: string; buyerId: string; area: string; rate: string; agreed: number | null; date: string; parts: Part[]; pan: string; bookingId: string; note: string; address: string; advance: number | null; paidBy: PaidBy };

// The website's own booking ID: BR-012
async function nextBookingId(prefix?: string | null) {
  const { nextSequence } = await get<{ nextSequence: number }>('/flat-billings/next-sequence');
  return `${(prefix || 'BR').replace(/[-/]RCP$/i, '').replace(/\//g, '-')}-${String(nextSequence).padStart(3, '0')}`;
}

// Everything the form needs. Without an id it is for a new booking.
export async function getBookingForm(id?: string, projectId = '', flatId = '') {
  const [all, buyers, saved, company] = await Promise.all([getProjects(), getCustomers(), id ? getBooking(id) : undefined, getCompany()]);
  const projects = all.filter((one) => one.model === 'property_development').map((one) => ({ id: one.id, name: one.name }));
  const now = saved?.projectId || projectId || (projects.length === 1 ? projects[0].id : '');
  const form: BookingForm = saved
    ? { projectId: now, flatId: saved.flatId, buyerId: '', area: String(saved.area || ''), rate: String(saved.rate || ''), agreed: saved.value === priceOf(saved.area, saved.rate) ? null : saved.value, date: saved.date, parts: saved.parts, pan: saved.pan, bookingId: saved.bookingId, note: saved.terms[0] ?? '', address: saved.address, advance: null, paidBy: 'upi' }
    : { projectId: now, flatId, buyerId: '', area: '', rate: '', agreed: null, date: today(), parts: [], pan: '', bookingId: await nextBookingId(company.booking_prefix), note: text.booking.usualNote, address: '', advance: null, paidBy: 'upi' };
  return { id: id ?? newId(), form, projects, buyers, saved, flats: now ? await getFlats(now) : [] };
}
// The address of a buyer, for the receipt. It is asked only when none is saved.
export const getBuyerAddress = async (buyerId: string) => (await getPerson(buyerId)).address;

// The stage of the advance, and the website's names for how it was paid
export const advanceStage = 'Booking Advance';
const modes: Record<PaidBy, string> = { cash: 'Cash', upi: 'UPI', bank_transfer: 'Bank Transfer', cheque: 'Cheque' };

export type BookingData = Awaited<ReturnType<typeof getBookingForm>>;

type Buyer = { buyerName: string; buyerPhone: string; buyerAddress: string };
type Send = Omit<BookingForm, 'buyerId' | 'note' | 'address' | 'advance' | 'paidBy'> & { id: string; state: BookingState; project: string; flat: Pick<Flat, 'number' | 'floor' | 'block'> | { number: string; floorText: string; block: string }; terms: string[]; kept?: Booking['kept'] } & Buyer;

// POST /api/flat-billings, for a new booking and for a change. The API replaces the whole booking, so all of it is sent.
async function send({ id, state, project, flat, terms, kept, buyerName, buyerPhone, buyerAddress, ...form }: Send) {
  const price = form.agreed ?? priceOf(Number(form.area), Number(form.rate));
  await saveMoney<void>('/flat-billings', {
    flatBilling: {
      id,
      date: form.date,
      bookingId: form.bookingId.trim(),
      bookingStatus: state,
      projectId: form.projectId,
      projectName: project,
      projectUnitId: form.flatId,
      flatNo: flat.number,
      floor: 'floorText' in flat ? flat.floorText : floorName(flat.floor),
      blockTower: flat.block,
      buyerName,
      buyerPhone,
      buyerAddress,
      buyerPanAadhar: form.pan.trim(),
      areaSqft: form.area,
      ratePerSqft: form.rate,
      agreementValue: form.agreed ?? '',
      // It cannot be more than the price, which may be lower now
      balanceDue: kept?.balanceDue == null ? '' : Math.min(kept.balanceDue, price),
      paymentMode: kept?.paymentMode ?? '',
      dueDate: kept?.dueDate ?? '',
      payments: form.parts.map((one) => ({ stage: one.stage, amount: one.amount, dueDate: one.dueOn, status: one.state })),
      terms,
    },
  });
}

// Gives the booking's id. A new buyer gets a billing record first, so invoices and invitations find them.
// An advance is a paid part of the plan, for the booking receipt, and also a payment like any other, so the totals are right.
// The payment comes second, because the booking links the buyer to the project. unpaid: the booking is saved, but that payment not.
export async function saveBooking(form: BookingForm, { id, projects, buyers, saved, flats: first }: BookingData, flats: Flat[], state: BookingState): Promise<{ id: string; unpaid: boolean }> {
  const flat = [...flats, ...first].find((one) => one.id === form.flatId);
  if (!flat) throw new ApiError(text.booking.chooseFlat, 400);
  const contact: Person | undefined = buyers.find((one) => one.id === form.buyerId);
  if (!saved && !contact) throw new ApiError(text.booking.chooseBuyer, 400);
  const customerId = contact && (await getBillingId(contact.id));
  const advance = saved ? 0 : (form.advance ?? 0);
  const { address, paidBy, ...booking } = form;
  await send({
    ...booking,
    parts: [...(advance ? [{ stage: advanceStage, amount: advance, dueOn: form.date, state: 'Paid' }] : []), ...form.parts],
    id,
    state,
    project: saved?.project ?? projects.find((one) => one.id === form.projectId)?.name ?? '',
    flat,
    buyerName: saved?.buyer ?? contact?.name ?? '',
    buyerPhone: saved?.phone ?? contact?.phone ?? '',
    buyerAddress: address.trim(),
    terms: [form.note.trim(), ...(saved?.terms.slice(1) ?? [])],
    kept: saved?.kept ?? { balanceDue: null, paymentMode: advance ? modes[paidBy] : null, dueDate: null },
  });
  if (!advance) return { id, unpaid: false };
  try {
    await saveMoney<void>('/receipts', { receipt: { customerId, projectId: form.projectId, amount: advance, paymentMethod: paidBy, receivedDate: form.date, notes: text.booking.advanceNote(flat.number) } });
    return { id, unpaid: false };
  } catch {
    return { id, unpaid: true };
  }
}

// The same booking with another state. Booked locks the flat, and cancelled sets it free.
export async function setBookingState(id: string, state: BookingState) {
  const one = await getBooking(id);
  await send({
    id,
    state,
    projectId: one.projectId,
    project: one.project,
    flatId: one.flatId,
    flat: { number: one.flat, floorText: one.floor, block: one.block },
    area: String(one.area),
    rate: String(one.rate),
    agreed: one.value === priceOf(one.area, one.rate) ? null : one.value,
    date: one.date,
    parts: one.parts,
    pan: one.pan,
    bookingId: one.bookingId,
    buyerName: one.buyer,
    buyerPhone: one.phone,
    buyerAddress: one.address,
    terms: one.terms,
    kept: one.kept,
  });
}

export const removeBooking = (id: string) => remove(`/flat-billings/${id}`);
