import { Contact, requestPermissionsAsync } from 'expo-contacts';
import { Platform } from 'react-native';
import { text } from '@/en';
import { showToast } from '@/toast';

export const canPickContact = Platform.OS !== 'web';

// One name and number from the phone's contacts, or nothing when the person goes back. Only that one is read.
export async function pickContact() {
  try {
    const { granted } = await requestPermissionsAsync();
    if (!granted) return void showToast(text.personForm.notAllowed, true);
    const contact = await Contact.presentPicker();
    if (!contact) return;
    const [name, phones] = await Promise.all([contact.getFullName(), contact.getPhones()]);
    // A mobile number first, when the contact has a landline too
    const numbers = phones.map((one) => (one.number ?? '').replace(/\D/g, '').slice(-10));
    return { name: name ?? '', phone: numbers.find((one) => /^[6-9]\d{9}$/.test(one)) ?? '' };
  } catch {
    showToast(text.personForm.noContacts, true);
  }
}
