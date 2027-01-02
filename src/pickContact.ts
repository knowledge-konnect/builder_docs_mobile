import { requireOptionalNativeModule } from 'expo';
import { text } from '@/en';
import { showToast } from '@/toast';

// modules/phone-contact: Android's own contact list, which gives only the chosen number and needs no permission
const phone = requireOptionalNativeModule<{ pick(): Promise<{ name: string; phone: string } | null> }>('PhoneContact');
export const canPickContact = !!phone;

// One name and number from the phone's contacts, or nothing when the person goes back
export async function pickContact() {
  try {
    const one = await phone?.pick();
    if (!one) return;
    const number = one.phone.replace(/\D/g, '').slice(-10);
    return { name: one.name, phone: /^[6-9]\d{9}$/.test(number) ? number : '' };
  } catch {
    showToast(text.personForm.noContacts, true);
  }
}
