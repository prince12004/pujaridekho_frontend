export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
  // Field-level validation errors read better than a bare "Validation failed".
  const errors = (error as { response?: { data?: { errors?: Record<string, string[] | undefined> } } })?.response?.data?.errors;
  const detail = errors ? Object.entries(errors).flatMap(([field, list]) => (list ?? []).map((m) => `${field}: ${m}`))[0] : undefined;
  if (message === "Validation failed" && detail) return `Validation failed — ${detail}`;
  return message ?? fallback;
}
