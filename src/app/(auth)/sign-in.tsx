import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";

import {
  AuthScreen,
  Field,
  FieldError,
  LinkText,
  PrimaryButton,
} from "@/features/auth/components/auth-form";
import {
  codeSchema,
  signInSchema,
  type CodeFormSchema,
  type SignInFormSchema,
} from "@/features/auth/schema";
import { useSignInFlow } from "@/features/auth/use-sign-in-flow";

export default function SignInScreen() {
  const { needsCode, busy, fieldErrors, submit, verify, resendCode, reset } =
    useSignInFlow();

  const signInForm = useForm<SignInFormSchema>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const codeForm = useForm<CodeFormSchema>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });

  if (needsCode) {
    return (
      <AuthScreen title="Verify your account">
        <Controller
          control={codeForm.control}
          name="code"
          render={({ field, fieldState }) => (
            <Field
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter verification code"
              error={fieldState.error?.message}
            />
          )}
        />
        <FieldError message={fieldErrors.code?.message} />
        <PrimaryButton
          title="Verify"
          onPress={codeForm.handleSubmit(verify)}
          loading={busy}
        />
        <LinkText
          title="I need a new code"
          onPress={resendCode}
        />
        <LinkText title="Start over" onPress={reset} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to your account">
      <Controller
        control={signInForm.control}
        name="email"
        render={({ field, fieldState }) => (
          <Field
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="Email Address"
            error={fieldState.error?.message}
          />
        )}
      />
      <FieldError message={fieldErrors.identifier?.message} />

      <Controller
        control={signInForm.control}
        name="password"
        render={({ field, fieldState }) => (
          <Field
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            secureTextEntry
            autoComplete="current-password"
            placeholder="Password"
            error={fieldState.error?.message}
          />
        )}
      />
      <FieldError message={fieldErrors.password?.message} />

      <PrimaryButton
        title="Sign In"
        onPress={signInForm.handleSubmit(submit)}
        loading={busy}
      />

      <View className="flex-row justify-center">
        <Text className="text-brand-text-muted">
          Don&apos;t have an account?{" "}
        </Text>
        <Link href="/sign-up" replace>
          <Text className="font-semibold text-brand-blue">Sign Up</Text>
        </Link>
      </View>
    </AuthScreen>
  );
}
