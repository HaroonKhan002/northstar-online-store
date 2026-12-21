require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./config/db");

async function createAdmin() {
  const email = "admin@store.com";
  const password = "Admin123!";
  const [existing] = await db.query("SELECT id FROM users WHERE email=?", [email]);

  if (existing.length) {
    console.log("Admin account already exists:", email);
  } else {
    const hash = await bcrypt.hash(password, 10);
    await db.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ["Store Admin", email, hash]
    );
    console.log("Admin account created.");
  }
  console.log("Test login: admin@store.com / Admin123!");
  await db.end();
}

createAdmin().catch(error => {
  console.error(error);
  process.exit(1);
});
