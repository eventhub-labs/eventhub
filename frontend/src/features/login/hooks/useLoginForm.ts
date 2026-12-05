import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";

import { loginUser } from "@/api/auth";
import { getLoginServerErrors } from "@/features/login/login-mappers";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/login/login-schema";

const defaultValues: LoginFormValues = {
  email: "",
  password: "",
};

export function useLoginForm() {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues,
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await loginUser(values);
    } catch (error) {
      const serverErrors = getLoginServerErrors(error);
      switch (serverErrors.kind) {
        case "wrong-credentials":
          // Keep the email: most often only the password needs retyping.
          form.resetField("password");
          form.setError("root.server", { type: "server", message: serverErrors.message });
          form.setFocus("password");
          break;
        case "fields":
          serverErrors.errors.forEach(([field, message], index) => {
            form.setError(field, { type: "server", message }, { shouldFocus: index === 0 });
          });
          break;
        case "form":
          form.setError("root.server", { type: "server", message: serverErrors.message });
          break;
      }
      return;
    }
    // Replace so Back doesn't return to the login form while signed in.
    navigate("/dashboard", { replace: true });
  });

  return { form, onSubmit };
}
