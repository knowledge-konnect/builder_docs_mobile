import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { AddMenu } from '@/components/AddMenu';
import { Tab, TabRow } from '@/components/Tab';
import { text } from '@/en';
import { BuildingsIcon, CurrencyInrIcon, HouseIcon, ListIcon, PlusIcon } from '@/icons';
import { colors, space } from '@/theme';

// The owner's tabs, with Add in the middle
export function TabBar() {
  const [adding, setAdding] = useState(false);
  return (
    <TabRow>
      <Tab href="/home" title={text.tabs.home} icon={HouseIcon} />
      <Tab href="/projects" title={text.tabs.projects} icon={BuildingsIcon} />
      <Pressable accessibilityRole="button" accessibilityLabel={text.tabs.add} onPress={() => setAdding(true)} style={({ pressed }) => [styles.add, pressed && { opacity: 0.85 }]}>
        <PlusIcon size={28} color={colors.white} weight="bold" />
      </Pressable>
      <Tab href="/money" title={text.tabs.money} icon={CurrencyInrIcon} />
      <Tab href="/more" title={text.tabs.more} icon={ListIcon} />
      <AddMenu open={adding} close={() => setAdding(false)} />
    </TabRow>
  );
}

const styles = StyleSheet.create({
  add: { width: 56, height: 56, marginHorizontal: space.xs, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
