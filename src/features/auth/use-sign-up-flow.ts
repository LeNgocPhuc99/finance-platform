import { useAuth, useSignUp } from "@clerk/expo";

import type { CodeFormSchema, SignUpFormSchema } from "@/features/auth/schema";
import { useFinalizeNavigation } from "@/features/auth/use-finalize-navigation";

/** Clerk email + password sign-up with email code verification. */
export function useSignUpFlow() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const navigate = useFinalizeNavigation();

  const submit = async ({
    firstName,
    lastName,
    email,
    password,
  }: SignUpFormSchema) => {
    const { error } = await signUp.password({
      emailAddress: email,
      password,
      firstName,
      lastName,
    });
    if (error) return;
    await signUp.verifications.sendEmailCode();
  };

  const verify = async ({ code }: CodeFormSchema) => {
    const { error } = await signUp.verifications.verifyEmailCode({ code });
    if (error) return;
    if (signUp.status === "complete") await signUp.finalize({ navigate });
  };

  return {
    isDone: signUp.status === "complete" || !!isSignedIn,
    needsCode:
      signUp.status === "missing_requirements" &&
      signUp.unverifiedFields.includes("email_address") &&
      signUp.missingFields.length === 0,
    busy: fetchStatus === "fetching",
    fieldErrors: errors.fields,
    submit,
    verify,
    resendCode: () => signUp.verifications.sendEmailCode(),
    reset: () => signUp.reset(),
  };
}
