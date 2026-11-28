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
  signUpSchema,
  type CodeFormSchema,
  type SignUpFormSchema,
} from "@/features/auth/schema";
import { useSignUpFlow } from "@/features/auth/use-sign-up-flow";

export default function SignUpScreen() {
  const {
    isDone,
    needsCode,
    busy,
    fieldErrors,
    submit,
    verify,
    resendCode,
    reset,
  } = useSignUpFlow();

  const signUpForm = useForm<SignUpFormSchema>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
    mode: "onTouched",
  });
  const formErrors = signUpForm.formState.errors;

  const codeForm = useForm<CodeFormSchema>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });

  if (isDone) return null;

  if (needsCode) {
    return (
      <AuthScreen
        title="Verify your account"
        subtitle={`We sent a code to ${signUpForm.getValues("email")}`}
      >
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
    <AuthScreen
      title="Create account"
      subtitle="Track your money, powered by AI"
    >
      <View className="flex-row gap-3">
        <Controller
          control={signUpForm.control}
          name="firstName"
          render={({ field }) => (
            <Field
              containerClassName="flex-1"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              autoComplete="given-name"
              placeholder="First name"
            />
          )}
        />
        <Controller
          control={signUpForm.control}
          name="lastName"
          render={({ field }) => (
            <Field
              containerClassName="flex-1"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              autoComplete="family-name"
              placeholder="Last name"
            />
          )}
        />
      </View>
      <FieldError
        message={formErrors.firstName?.message ?? formErrors.lastName?.message}
      />

      <Controller
        control={signUpForm.control}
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
      <FieldError message={fieldErrors.emailAddress?.message} />

      <Controller
        control={signUpForm.control}
        name="password"
        render={({ field, fieldState }) => (
          <Field
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Password"
            error={fieldState.error?.message}
          />
        )}
      />
      <FieldError message={fieldErrors.password?.message} />

      <PrimaryButton
        title="Sign Up"
        onPress={signUpForm.handleSubmit(submit)}
        loading={busy}
      />

      <View className="flex-row justify-center">
        <Text className="text-brand-text-muted">Already have an account? </Text>
        <Link href="/sign-in" replace>
          <Text className="font-semibold text-brand-blue">Sign In</Text>
        </Link>
      </View>
    </AuthScreen>
  );
}
