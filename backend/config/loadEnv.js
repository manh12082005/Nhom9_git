const path = require("node:path");
const dotenv = require("dotenv");

// Resolve from this file so backend commands always read backend/.env,
// regardless of the shell's current working directory.
dotenv.config({ path: path.resolve(__dirname, "../.env") });
