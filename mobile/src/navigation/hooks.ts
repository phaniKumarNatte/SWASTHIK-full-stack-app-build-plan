import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/auth';
import { useToast } from '../context/toast';
import { useI18n } from '../i18n';

/** Returns a check that is true for signed-in users and otherwise sends guests to Login. */
export function useRequireLogin() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const toast = useToast();
  const { t } = useI18n();
  return () => {
    if (user) return true;
    toast(t('loginNeeded'));
    navigation.navigate('Login');
    return false;
  };
}
