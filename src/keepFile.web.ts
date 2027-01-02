// Used only when the app is opened in a browser to check screens
export const keepFile = async (uri: string, _name: string) => uri;
export const deleteKept = (_uri: string) => {};
export const isThere = (uri: string) => !uri.startsWith('blob:'); // the browser forgets those when the page loads again
