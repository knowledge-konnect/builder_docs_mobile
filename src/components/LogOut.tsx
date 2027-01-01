import { logOut } from '@/api/account';
import { Button } from '@/components/Button';
import { text } from '@/en';
import { SignOutIcon } from '@/icons';
import { openApp } from '@/openApp';

export const LogOut = () => <Button title={text.more.logOut} icon={SignOutIcon} kind="danger" onPress={() => logOut().finally(() => openApp('/login'))} />;
