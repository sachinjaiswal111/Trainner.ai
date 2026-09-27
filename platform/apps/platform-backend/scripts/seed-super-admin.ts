import { parseArgs } from "node:util";
import { z } from "zod";
import { adminsRepository, closeDal, initDal, usersRepository, withTransaction } from "@trainerr/dal";
import { ADMIN_ROLE } from "@trainerr/permissions";
import { phoneSchema } from "@trainerr/types";
import { env } from "../src/config/env.config";

// Creates the first SUPER_ADMIN: a users row (the login identity) + an admins
// row. No password - the admin sets one via the WhatsApp OTP flow.
//   pnpm --filter @trainerr/platform-backend seed:super-admin --phone +919876543210 --email a@b.com --name "Jane Doe"
const argsSchema = z.object({
  phone: phoneSchema,
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(1),
});

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { phone: { type: "string" }, email: { type: "string" }, name: { type: "string" } },
  });
  const args = argsSchema.parse(values);

  initDal(env.DATABASE_URL);
  try {
    const admin = await withTransaction(async (tx) => {
      const roleId = await adminsRepository.findRoleIdByName(ADMIN_ROLE.SUPER_ADMIN, tx);
      if (!roleId) throw new Error("admin_roles is empty - run `pnpm --filter @trainerr/db db:seed` first");
      const user = await usersRepository.insertUser({ phone: args.phone, email: args.email }, tx);
      return adminsRepository.insertAdmin({ userId: user.id, email: args.email, name: args.name, roleId }, tx);
    });
    console.log(`Created SUPER_ADMIN (admin id ${admin.id}). Set a password via POST /api/v1/auth/otp/request (purpose: password_set).`);
  } finally {
    await closeDal();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
