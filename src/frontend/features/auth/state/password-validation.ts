export function readConfirmedPassword(form: HTMLFormElement) {
  const password = form.elements.namedItem("password");
  const confirm = form.elements.namedItem("confirmPassword");
  if (!(password instanceof HTMLInputElement) || !(confirm instanceof HTMLInputElement)) return null;

  if (password.value !== confirm.value) {
    confirm.focus();
    return null;
  }
  return password.value;
}
