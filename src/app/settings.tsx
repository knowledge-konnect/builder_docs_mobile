import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type CompanyForm, getCompany, saveCompany, type TextName, toCompanyForm } from '@/api/company';
import { getUsedModels } from '@/api/projects';
import { type BusinessModel, businessModels } from '@/businessModels';
import { Button } from '@/components/Button';
import { Choices } from '@/components/Choices';
import { Field } from '@/components/Field';
import { Fold, Group } from '@/components/Group';
import { LeaveGuard } from '@/components/LeaveGuard';
import { Loading } from '@/components/Loading';
import { SaveFooter } from '@/components/SaveFooter';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { TopBar } from '@/components/TopBar';
import { text } from '@/en';
import { CheckCircleIcon, ImagesIcon } from '@/icons';
import { logoOf } from '@/logo';
import { gstCodes, states } from '@/states';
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
const validDays = [7, 15, 30, 45, 60, 90]; // the same as on the website

const getAll = () => Promise.all([getCompany(), getUsedModels()]);

export default function Settings() {
  const { data, failed, load } = useLoad(getAll);
  if (!data || failed) return <Loading failed={failed} retry={load} title={title} />;
  const [company, used] = data;
  return <Form first={toCompanyForm(company)} used={used} />;
}

// The same rules as the website's Settings page
const rules = {
  name: (value: string) => value !== '',
  phone: (value: string) => !value || /^[6-9]\d{9}$/.test(value),
  email: (value: string) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  pan_number: (value: string) => !value || /^[A-Z]{5}\d{4}[A-Z]$/.test(value),
  website: (value: string) => !value || /^([a-z][a-z\d+.-]*:\/\/)?[^\s/]+\.[^\s/]+(\/\S*)?$/i.test(value),
  pincode: (value: string) => !value || /^\d{6}$/.test(value),
  upi_id: (value: string) => !value || /^[\w.-]{2,}@[A-Za-z]{2,}$/.test(value),
  account_number: (value: string) => !value || /^[A-Z\d]{6,24}$/i.test(value),
  ifsc: (value: string) => !value || /^[A-Z]{4}0[A-Z\d]{6}$/.test(value),
};
type Checked = keyof typeof rules;
const isChecked = (name: string): name is Checked => name in rules;

function wrongGst({ gst_number, pan_number, state }: CompanyForm) {
  const gst = gst_number.trim();
  if (!gst) return;
  const code = gstCodes[state];
  if (code && !gst.startsWith(code)) return words.wrong.gstState(code, state);
  const pan = pan_number.trim();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[\dA-Z]$/.test(gst) || (pan && gst.slice(2, 12) !== pan)) return words.wrong.gst_number;
}

function Form({ first, used }: { first: CompanyForm; used: BusinessModel[] }) {
  const [before] = useState(first);
  const [now, setNow] = useState(first);
  const [rate, setRate] = useState(String(first.taxRate));
  const [tried, setTried] = useState(false);
  const saving = useSave();
  const set = (change: Partial<CompanyForm>) => setNow((old) => ({ ...old, ...change }));

  // What was saved on the website and not changed here is not checked again
  const wrong = (name: TextName): string | undefined => {
    if (name === 'gst_number') return (['gst_number', 'pan_number', 'state'] as const).some((one) => now[one] !== before[one]) ? wrongGst(now) : undefined;
    return isChecked(name) && (name === 'name' || now[name] !== before[name]) && !rules[name](now[name].trim()) ? words.wrong[name] : undefined;
  };
  const wrongTax = !(Number(rate) >= 0 && Number(rate) <= 100);
  const someWrong = ([...Object.keys(rules), 'gst_number'] as TextName[]).some(wrong) || wrongTax || now.models.length === 0;
  const shownWrong = (...names: TextName[]) => tried && names.some((name) => !!wrong(name));
  const shows = (...values: (string | false)[]) => values.filter(Boolean).join(', ');

  const field = (name: Exclude<TextName, 'logo_url' | 'signature_url'>, clean = (typed: string) => typed) => ({
    label: words[name],
    value: now[name],
    onChangeText: (typed: string) => set({ [name]: clean(typed) }),
    error: tried ? wrong(name) : undefined,
  });
  const capitals = (typed: string) => typed.replace(/\s/g, '').toUpperCase();
  const digits = (typed: string) => typed.replace(/\D/g, '');

  const pick = async (name: 'logo_url' | 'signature_url') => {
    const picked = await chooseLogo();
    if (!picked) return;
    try {
      // A signature is always saved with its clear background
      set({ [name]: name === 'logo_url' ? await logoOf(picked) : await logoOf({ ...picked, png: true }, 600) });
    } catch {
      showToast(words.logoFailed);
    }
  };
  const save = () => {
    setTried(true);
    if (someWrong) return;
    saving.run(
      () => saveCompany(before, now),
      () => {
        showToast(text.saved);
        router.back();
      },
    );
  };
  const terms = now.terms.split('\n').filter((one) => one.trim()).length;

  return (
    <Screen header={<TopBar title={title} />} footer={<SaveFooter saving={tried && someWrong ? { ...saving, problem: words.check } : saving} title={words.save} onPress={save} />}>
      <LeaveGuard when={JSON.stringify(now) !== JSON.stringify(before) && !saving.busy} />
      <Text color={colors.muted}>{words.body}</Text>
      <View style={styles.logo}>
        <View style={styles.picture}>{now.logo_url ? <Image source={{ uri: now.logo_url }} contentFit="contain" accessibilityLabel={words.logo} style={{ width: 72, height: 72 }} /> : <ImagesIcon size={32} color={colors.primaryText} weight="duotone" />}</View>
        <View style={{ flex: 1, gap: space.xs }}>
          <Button title={now.logo_url ? words.changeLogo : words.addLogo} kind="small" onPress={() => pick('logo_url')} />
          {now.logo_url !== '' && <Button title={words.remove} label={`${words.remove}: ${words.logo}`} kind="link" onPress={() => set({ logo_url: '' })} />}
        </View>
      </View>
      <Group>
        <Field {...field('name')} autoCapitalize="words" />
        <Field {...field('phone', (typed) => digits(typed).slice(-10))} keyboardType="phone-pad" />
        <Field {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field {...field('gst_number', capitals)} autoCapitalize="characters" autoCorrect={false} maxLength={15} />
      </Group>
      <Section title={text.moreDetails}>
        <Group>
          <Fold title={words.addressTitle} shows={shows(now.city, now.state)} wrong={shownWrong('pincode')}>
            <Field {...field('address')} autoCapitalize="words" multiline />
            <Field {...field('city')} autoCapitalize="words" />
            <Select label={words.state} options={[...states, ...(now.state && !states.includes(now.state) ? [now.state] : [])].map((name) => ({ value: name, title: name }))} value={now.state} onChange={(state) => set({ state })} />
            <Field {...field('pincode', (typed) => digits(typed).slice(0, 6))} keyboardType="number-pad" />
          </Fold>
          <Fold title={words.pay} shows={shows(now.upi_id, now.bank_name)} wrong={shownWrong('upi_id', 'account_number', 'ifsc')}>
            <Field {...field('upi_id', (typed) => typed.trim())} hint={words.upiNote} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
            <Field {...field('bank_name')} autoCapitalize="words" />
            <Field {...field('account_name')} autoCapitalize="words" />
            <Field {...field('account_number', capitals)} keyboardType="number-pad" maxLength={24} />
            <Field {...field('ifsc', capitals)} autoCapitalize="characters" autoCorrect={false} maxLength={11} />
            <Field {...field('branch')} autoCapitalize="words" />
            <Choices label={words.showBank} options={yesNo} value={now.showBank ? 'yes' : 'no'} onChange={(value) => set({ showBank: value === 'yes' })} />
          </Fold>
          <Fold title={words.sign} shows={shows(now.authorized_person, now.signature_url !== '' && words.hasSignature)}>
            <Field {...field('authorized_person')} autoCapitalize="words" />
            <Field {...field('designation')} autoCapitalize="words" />
            <View style={styles.signature}>
              {now.signature_url !== '' && <Image source={{ uri: now.signature_url }} contentFit="contain" accessibilityLabel={words.signature} style={{ height: 80 }} />}
              <Button title={now.signature_url ? words.changeSignature : words.addSignature} kind="small" onPress={() => pick('signature_url')} />
              {now.signature_url !== '' && <Button title={words.remove} label={`${words.remove}: ${words.signature}`} kind="link" onPress={() => set({ signature_url: '' })} />}
            </View>
          </Fold>
          <Fold title={words.quotations} shows={shows(words.days(now.validDays), now.taxRate > 0 && `${now.default_tax_name} ${now.taxRate}%`)} wrong={tried && wrongTax}>
            <Select label={words.validity} options={[...new Set([...validDays, now.validDays])].sort((a, b) => a - b).map((days) => ({ value: String(days), title: words.days(days) }))} value={String(now.validDays)} onChange={(days) => set({ validDays: Number(days) })} />
            <Field
              label={words.taxRate}
              value={rate}
              onChangeText={(typed) => {
                const clean = typed.replace(/[^\d.]/g, '');
                setRate(clean);
                set({ taxRate: Number(clean) || 0 });
              }}
              error={tried && wrongTax ? words.wrong.tax : undefined}
              keyboardType="decimal-pad"
              maxLength={6}
            />
            <Field {...field('default_tax_name')} />
            <Field {...field('quotation_prefix')} autoCapitalize="characters" autoCorrect={false} />
            {now.models.includes('property_development') && <Field {...field('booking_prefix')} autoCapitalize="characters" autoCorrect={false} />}
          </Fold>
          <Fold title={words.terms} shows={words.termsCount(terms)}>
            <Field label={words.terms} value={now.terms} onChangeText={(value) => set({ terms: value })} hint={words.termsNote} multiline />
          </Fold>
          <Fold title={words.models} shows={shows(...businessModels.filter((one) => now.models.includes(one)).map((one) => text.projectForm.models[one]))} wrong={now.models.length === 0}>
            {businessModels.map((one) => {
              const on = now.models.includes(one);
              const locked = on && used.includes(one);
              return (
                <Pressable
                  key={one}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: locked }}
                  disabled={locked}
                  onPress={() => set({ models: on ? now.models.filter((model) => model !== one) : [...now.models, one] })}
                  style={({ pressed }) => [styles.model, pressed && { backgroundColor: colors.soft }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text size="strong">{text.projectForm.models[one]}</Text>
                    <Text size="small" color={colors.muted}>
                      {locked ? words.inUse : words.modelNotes[one]}
                    </Text>
                  </View>
                  {on ? <CheckCircleIcon size={28} color={locked ? colors.muted : colors.primary} weight="fill" /> : <View style={styles.off} />}
                </Pressable>
              );
            })}
            {now.models.length === 0 && (
              <Text color={colors.red} style={{ padding: 16 }}>
                {words.wrong.models}
              </Text>
            )}
          </Fold>
          <Fold title={words.about} shows={shows(now.pan_number, now.contact_person)} wrong={shownWrong('pan_number', 'website')}>
            <Field {...field('pan_number', capitals)} autoCapitalize="characters" autoCorrect={false} maxLength={10} />
            <Field {...field('contact_person')} autoCapitalize="words" />
            <Field {...field('tagline')} />
            <Field {...field('website', (typed) => typed.trim())} keyboardType="url" autoCapitalize="none" autoCorrect={false} />
          </Fold>
        </Group>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  picture: { ...box, width: 88, height: 88, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  signature: { gap: space.s, padding: 16 },
  model: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 16, paddingVertical: space.s },
  off: { width: 24, height: 24, margin: 2, borderWidth: 2, borderColor: colors.fieldBorder, borderRadius: 12 },
});
