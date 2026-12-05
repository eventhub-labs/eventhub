import { AuthLayout } from "@/components/AuthLayout";
import { RegisterForm } from "@/features/register/components/RegisterForm";
import { RegisterIntro } from "@/features/register/components/RegisterIntro";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function RegisterPage() {
  useDocumentTitle("Create account · EventHub");
  return <AuthLayout intro={<RegisterIntro />} form={<RegisterForm />} />;
}
