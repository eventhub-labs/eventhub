import { AuthLayout } from "@/components/AuthLayout";
import { RegisterForm } from "@/features/register/components/RegisterForm";
import { RegisterIntro } from "@/features/register/components/RegisterIntro";

export function RegisterPage() {
  return <AuthLayout intro={<RegisterIntro />} form={<RegisterForm />} />;
}
