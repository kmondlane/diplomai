// Loads settings for the server. Keys live only here, on the server: never send
// one to the browser, put one in a page, or print one.
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// The .env file sits in the project folder, one level above server/. Real
// environment variables win over the file.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
