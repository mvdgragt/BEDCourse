import "./instrument.js"; // must be the first import
import app from "./app.js";
import { testDatabaseConnection } from "./db.js";

const port = process.env.PORT ?? 3000;

await testDatabaseConnection();

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
