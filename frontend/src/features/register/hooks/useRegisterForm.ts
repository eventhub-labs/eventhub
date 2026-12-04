import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";

import { registerUser } from "@/api/auth";
import {
  getRegisterServerErrors,
  toRegisterRequest,
} from "@/features/register/register-mappers";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/register/register-schema";

const defaultValues: RegisterFormValues = {
  email: "",
  username: "",
  name: "",
  surname: "",
  password: "",
  confirmPassword: "",
};

export function useRegisterForm() {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues,
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await registerUser(toRegisterRequest(values));
    } catch (error) {
      const serverErrors = getRegisterServerErrors(error);
      if (serverErrors.kind === "fields") {
        serverErrors.errors.forEach(([field, message], index) => {
          form.setError(field, { type: "server", message }, { shouldFocus: index === 0 });
        });
      } else {
        form.setError("root.server", { type: "server", message: serverErrors.message });
      }
      return;
    }
    // Replace so Back doesn't return to a filled-in form for an account that now exists.
    navigate("/dashboard", { replace: true });
  });

  return { form, onSubmit };
}
