// What the API keeps as a project document
export const fileTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
export const maxFile = 7 * 1024 * 1024;

// read gives the file in base64
export type PickedFile = { name: string; size: number; read: () => Promise<string> };
