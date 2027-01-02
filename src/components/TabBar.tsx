import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AddMenu } from '@/components/AddMenu';
import { Press } from '@/components/Press';
import { Tab, TabRow } from '@/components/Tab';
import { text } from '@/en';
import { BuildingsIcon, CurrencyInrIcon, HouseIcon, ListIcon, PlusIcon } from '@/icons';
import { colors, lift, space } from '@/theme';

// The owner's tabs, with Add in the middle
export function TabBar() {
  const [adding, setAdding] = useState(false);
  return (
    <TabRow>
      <Tab href="/home" title={text.tabs.home} icon={HouseIcon} />
      <Tab href="/projects" title={text.tabs.projects} icon={BuildingsIcon} />
      <Press accessibilityRole="button" accessibilityLabel={text.tabs.add} onPress={() => setAdding(true)} depth={0.9} style={styles.add}>
        <PlusIcon size={28} color={colors.white} weight="bold" />
      </Press>
      <Tab href="/money" title={text.tabs.money} icon={CurrencyInrIcon} />
      <Tab href="/more" title={text.tabs.more} icon={ListIcon} />
      <AddMenu open={adding} close={() => setAdding(false)} />
    </TabRow>
  );
}

const styles = StyleSheet.create({
  add: { width: 54, height: 54, marginHorizontal: space.s, borderRadius: 19, boxShadow: lift.gold, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
