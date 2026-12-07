// Set a user's password by admin (phone accounts have no email reset).
// node --env-file=.env.local scripts/set-password.mjs <phone-or-email> [new-password]
// Without new-password it only looks the account up.
import { createClient } from "@supabase/supabase-js";

const [id, password] = process.argv.slice(2);
if (!id) throw new Error("usage: set-password.mjs <phone-or-email> [new-password]");
const digits = id.replace(/\D/g, "");
const email = id.includes("@") ? id.toLowerCase() : `${digits.length === 10 ? "91" + digits : digits}@ourcml.com`;

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
let user;
for (let page = 1; !user; page++) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  user = data.users.find((u) => u.email?.toLowerCase() === email);
  if (data.users.length < 1000) break;
}
if (!user) throw new Error(`no account ${email}`);
console.log(`found ${email} id=${user.id} created=${user.created_at} last_sign_in=${user.last_sign_in_at}`);

if (password) {
  if (password.length < 6) throw new Error("password must be at least 6 characters");
  const { error } = await sb.auth.admin.updateUserById(user.id, { password });
  if (error) throw error;
  console.log("password updated");
}
