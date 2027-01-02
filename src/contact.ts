import { Linking } from 'react-native';
import { website } from '@/api/access';
import { text } from '@/en';
import { showToast } from '@/toast';

// A page of the website: Privacy or Terms
export const openPage = (page: 'privacy' | 'terms') => open(`${website}/${page}`);

const open = (address: string) => Linking.openURL(address).catch(() => showToast(text.cannotOpen, true));

// Opens WhatsApp with the message ready. Without a phone number, WhatsApp asks whom to send it to.
export const openWhatsApp = (message: string, phone = '') => open(`https://wa.me/${phone && `91${phone}`}?text=${encodeURIComponent(message)}`);

export const callPhone = (phone: string) => (phone ? open(`tel:+91${phone}`) : showToast(text.noPhone, true));
