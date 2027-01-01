import { get } from '@/api/client';

export type Guide = {
  done: { customer: boolean; quotation: boolean; project: boolean; payment: boolean };
  readyForProject: { quotationId: string; number: string; projectName: string | null; customerName: string | null }[];
};

// GET /api/getting-started: the first steps of a new company, and accepted quotations without a project
export const getGuide = () => get<Guide>('/getting-started');
