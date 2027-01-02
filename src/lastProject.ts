import { getSaved, save } from '@/saved';

// The project of the last expense or photo on this phone, which the next one starts with
export const lastProject = () => getSaved<string>('last project');
export const keepLastProject = (id: string) => save('last project', id);
