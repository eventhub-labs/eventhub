import { AuthLayout } from "@/components/AuthLayout";
import { LoginForm } from "@/features/login/components/LoginForm";
import { LoginIntro } from "@/features/login/components/LoginIntro";

export function LoginPage() {
  return <AuthLayout intro={<LoginIntro />} form={<LoginForm />} />;
}
