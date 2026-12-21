export const ADMIN_EMAIL = "tecnofusion.it@gmail.com";

export function isAdminByEmail(user) {
  return (
    !!user &&
    user.emailVerified === true &&
    typeof user.email === "string" &&
    user.email.toLowerCase() === ADMIN_EMAIL
  );
}
