// An id made on the phone (UUID v4), so the server knows the same thing when it is sent twice
export const newId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (letter) => {
    const random = Math.floor(Math.random() * 16);
    return (letter === 'x' ? random : (random % 4) + 8).toString(16);
  });
