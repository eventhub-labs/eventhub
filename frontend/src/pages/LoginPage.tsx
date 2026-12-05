import { useSearchParams } from "react-router";

import { AuthLayout } from "@/components/AuthLayout";
import { getLoginNotice } from "@/features/auth/login-reason";
import { LoginForm } from "@/features/login/components/LoginForm";
import { LoginIntro } from "@/features/login/components/LoginIntro";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function LoginPage() {
  useDocumentTitle("Log in · EventHub");
  const [searchParams] = useSearchParams();
  const notice = getLoginNotice(searchParams.get("reason"));

  return <AuthLayout intro={<LoginIntro />} form={<LoginForm notice={notice} />} />;
}
