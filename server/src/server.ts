import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";


const port = 5000;

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
  void connectToMongoDB();
});