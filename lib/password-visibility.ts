export function passwordInputType(visible: boolean): "text" | "password" {
  return visible ? "text" : "password";
}

export function passwordToggleLabel(
  visible: boolean,
): "Hide password" | "Show password" {
  return visible ? "Hide password" : "Show password";
}
