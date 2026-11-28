import { useSignIn } from "@clerk/expo";

import type { CodeFormSchema, SignInFormSchema } from "@/features/auth/schema";
import { useFinalizeNavigation } from "@/features/auth/use-finalize-navigation";

/** Clerk email + password sign-in, including new-device verification. */
export function useSignInFlow() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const navigate = useFinalizeNavigation();

  const finalize = () => signIn.finalize({ navigate });

  const submit = async ({ email, password }: SignInFormSchema) => {
    const { error } = await signIn.password({ emailAddress: email, password });
    if (error) return;

    if (signIn.status === "complete") {
      await finalize();
    } else if (signIn.status === "needs_client_trust") {
      // New device: Clerk requires an email code before the session is created.
      await signIn.mfa.sendEmailCode();
    }
  };

  const verify = async ({ code }: CodeFormSchema) => {
    const { error } = await signIn.mfa.verifyEmailCode({ code });
    if (error) return;
    if (signIn.status === "complete") await finalize();
  };

  return {
    needsCode: signIn.status === "needs_client_trust",
    busy: fetchStatus === "fetching",
    fieldErrors: errors.fields,
    submit,
    verify,
    resendCode: () => signIn.mfa.sendEmailCode(),
    reset: () => signIn.reset(),
  };
}
