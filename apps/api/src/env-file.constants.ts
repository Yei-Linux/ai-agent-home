import { fileURLToPath } from "node:url";

export const MISSING_FILE_CODE = "ENOENT";

export const API_ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));
