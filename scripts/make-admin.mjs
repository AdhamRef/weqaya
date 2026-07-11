/**
 * Promote a user to admin by name (or phone).
 *
 * Usage:
 *   node --env-file=.env scripts/make-admin.mjs "Adham Soliman"
 *   node --env-file=.env scripts/make-admin.mjs --phone 01000000000
 *
 * Defaults to promoting "Adham Soliman" when no argument is given.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const phoneFlag = args.indexOf("--phone");
  const byPhone = phoneFlag !== -1 ? args[phoneFlag + 1] : null;
  const name =
    !byPhone && args[0] && !args[0].startsWith("--")
      ? args[0]
      : "Adham Soliman";

  const where = byPhone
    ? { phone: byPhone }
    : // Case-insensitive exact match on the display name.
      { name: { equals: name, mode: "insensitive" } };

  const user = await prisma.user.findFirst({ where });

  if (!user) {
    console.error(
      `No user found for ${byPhone ? `phone ${byPhone}` : `name "${name}"`}.`,
    );
    const all = await prisma.user.findMany({
      select: { name: true, phone: true, role: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    console.error("\nExisting users:");
    for (const u of all) console.error(`  - ${u.name} (${u.phone}) [${u.role}]`);
    process.exitCode = 1;
    return;
  }

  if (user.role === "admin") {
    console.log(`${user.name} (${user.phone}) is already an admin. Nothing to do.`);
    return;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { role: "admin" },
  });
  console.log(
    `Promoted ${updated.name} (${updated.phone}) to admin. They must log in again to refresh their session.`,
  );
}

main()
  .catch((e) => {
    console.error("make-admin failed:", e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
