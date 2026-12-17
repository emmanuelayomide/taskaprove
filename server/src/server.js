import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";


dotenv.config();
const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);

app.get("/", (req, res)=>{
  res.send("Welcome to the Task Giver API");
})

app.get("/api/health", (req, res) => {
  res.json({ message: "Task Giver server is running" });
});

app.listen(PORT, (error) => {
  if (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
  console.log(`Server running on port ${PORT}`);
});