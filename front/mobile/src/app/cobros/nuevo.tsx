import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/features/auth/context/session-provider';
import { NewChargeForm } from '@/features/charges/components/new-charge-form';
import type { NewChargeInput } from '@/features/charges/policies/new-charge-form.policy';
import { createCharge } from '@/features/charges/services/charges.api';

export default function NuevoCobroScreen() {
  const router = useRouter();
  const { authedRequest } = useSession();
  const insets = useSafeAreaInsets();

  async function submit(input: NewChargeInput) {
    const charge = await createCharge(authedRequest, input);
    // replace: "atrás" desde el cobro regresa al panel, no a un formulario ya enviado.
    router.replace(`/cobros/${charge.id}`);
  }

  // Sin ScrollView externo: el formulario trae el suyo y deja la barra de cobro fija abajo.
  return <NewChargeForm onSubmit={submit} bottomInset={insets.bottom} />;
}
