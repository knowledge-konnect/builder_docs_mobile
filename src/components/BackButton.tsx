import { router } from 'expo-router';
import { IconButton } from '@/components/IconButton';
import { text } from '@/en';
import { ArrowLeftIcon } from '@/icons';
import { colors } from '@/theme';

export function BackButton() {
  return <IconButton color={colors.white} icon={ArrowLeftIcon} label={text.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
