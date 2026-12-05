interface FormErrorProps {
  /** Error that isn't tied to one field (network failure, unexpected server error). */
  message?: string;
}

// Same colour as FormField errors so form-level and field-level problems read alike.
export function FormError({ message }: FormErrorProps) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm font-medium text-rose-300">
      {message}
    </p>
  );
}
