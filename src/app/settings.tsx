import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Company, type CompanyDetails, getCompany, saveCompany } from '@/api/company';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { ImagesIcon } from '@/icons';
import { logoOf } from '@/logo';
import { chooseLogo } from '@/takePhoto';
import { box, colors, radius, space } from '@/theme';
import { showToast } from '@/toast';
import { useLoad } from '@/useLoad';
import { useSave } from '@/useSave';

const words = text.settings;
const title = text.more.settings.title;
const yesNo = [
  { value: 'yes', title: text.invoice.yes },
  { value: 'no', title: text.invoice.no },
] as const;

export default function Settings() {
  const { data: company, failed, load } = useLoad(getCompany);
  if (!company || failed) return <Loading failed={failed} retry={load} title={title} />;
  return <Form company={company} />;
}

// The same rules as the website's Settings page
const rules: { [name in keyof CompanyDetails]?: (value: string, pan: string) => boolean } = {
  name: (value) => value !== '',
  phone: (value) => !value || /^[6-9]\d{9}$/.test(value),
  email: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  gst_number: (value, pan) => !value || (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[\dA-Z]$/.test(value) && (!pan || value.slice(2, 12) === pan)),
  upi_id: (value) => !value || /^[\w.-]{2,}@[A-Za-z]{2,}$/.test(value),
  account_number: (value) => !value || /^\d{9,18}$/.test(value),
  ifsc: (value) => !value || /^[A-Z]{4}0[A-Z\d]{6}$/.test(value),
};

function Form({ company }: { company: Company }) {
  const [before] = useState<CompanyDetails>(() => ({
    name: company.name,
    phone: company.phone ?? '',
    email: company.email ?? '',
    address: company.address ?? '',
    gst_number: company.gst_number ?? '',
    upi_id: company.upi_id ?? '',
    bank_name: company.bank_name ?? '',
    account_name: company.account_name ?? '',
    account_number: company.account_number ?? '',
    ifsc: company.ifsc ?? '',
    logo_url: company.logo_url ?? '',
    city: company.city ?? '',
    state: company.state ?? 'Andhra Pradesh', // what PDFs show until another one is saved
  }));
  const [now, setNow] = useState(before);
  const [showBank, setShowBank] = useState(company.show_bank_on_pdf ?? false);
  const [tried, setTried] = useState(false);
  const saving = useSave();
  const names = Object.keys(before) as (keyof CompanyDetails)[];
  const changed = names.some((name) => now[name] !== before[name]) || showBank !== (company.show_bank_on_pdf ?? false);
  // What was saved on the website and not changed here is not checked again
  const wrong = (name: keyof CompanyDetails) => (name === 'name' || now[name] !== before[name]) && rules[name]?.(now[name].trim(), (company.pan_number ?? '').trim().toUpperCase()) === false;
  const someWrong = names.some(wrong);

  const field = (name: Exclude<keyof CompanyDetails, 'logo_url'>, clean = (typed: string) => typed) => ({
    label: words[name],
    value: now[name],
    onChangeText: (typed: string) => setNow((old) => ({ ...old, [name]: clean(typed) })),
    error: tried && wrong(name) ? words.wrong[name as keyof typeof words.wrong] : undefined,
  });
  const capitals = (typed: string) => typed.replace(/\s/g, '').toUpperCase();
  const digits = (typed: string) => typed.replace(/\D/g, '');

  const pick = async () => {
    const picked = await chooseLogo();
    if (!picked) return;
    try {
      const logo = await logoOf(picked);
      setNow((old) => ({ ...old, logo_url: logo }));
    } catch {
      showToast(words.logoFailed);
    }
  };
  const save = () => {
    setTried(true);
    if (someWrong) return;
    saving.run(
      () => saveCompany(now, showBank),
      () => {
        showToast(text.saved);
        router.back();
      },
    );
  };

  return (
    <Screen header={<TopBar title={title} />} footer={<SaveFooter saving={tried && someWrong ? { ...saving, problem: words.check } : saving} title={words.save} onPress={save} />}>
      <LeaveGuard when={changed && !saving.busy} />
      <Text color={colors.muted}>{words.body}</Text>
      <View style={styles.logo}>
        <View style={styles.picture}>{now.logo_url ? <Image source={{ uri: now.logo_url }} contentFit="contain" accessibilityLabel={words.logo} style={{ width: 72, height: 72 }} /> : <ImagesIcon size={32} color={colors.primaryText} weight="duotone" />}</View>
        <View style={{ flex: 1 }}>
          <Button title={now.logo_url ? words.changeLogo : words.addLogo} kind="small" onPress={pick} />
        </View>
      </View>
      <Field {...field('name')} autoCapitalize="words" />
      <Field {...field('phone', (typed) => digits(typed).slice(-10))} keyboardType="phone-pad" />
      <Field {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Field {...field('address')} autoCapitalize="words" />
      <Field {...field('city')} autoCapitalize="words" />
      <Field {...field('state')} autoCapitalize="words" />
      <Field {...field('gst_number', capitals)} autoCapitalize="characters" autoCorrect={false} maxLength={15} />
      <Section title={words.pay}>
        <View style={{ gap: space.l }}>
          <Field {...field('upi_id', (typed) => typed.trim())} hint={words.upiNote} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
          <Field {...field('bank_name')} autoCapitalize="words" />
          <Field {...field('account_name')} autoCapitalize="words" />
          <Field {...field('account_number', digits)} keyboardType="number-pad" maxLength={18} />
          <Field {...field('ifsc', capitals)} autoCapitalize="characters" autoCorrect={false} maxLength={11} />
          <Choices label={words.showBank} options={yesNo} value={showBank ? 'yes' : 'no'} onChange={(value) => setShowBank(value === 'yes')} />
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  picture: { ...box, width: 88, height: 88, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
