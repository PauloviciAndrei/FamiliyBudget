const { execSync } = require("child_process");

module.exports = async () => {
  process.env.DATABASE_URL = "file:./test.db";
  execSync("npx prisma db push --skip-generate --accept-data-loss", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
  });
};
