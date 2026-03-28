import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRouter from "./routes/user.route";
import blogRouter from "./routes/blog.route";
import adminRouter from './routes/admin.route';
import { errorHandler } from "./middleware/error.middle";
const app = express();

app.use(
  cors({
    origin: "http://localhost:5173", // frontend URL
    credentials: true, // allow cookies to be sent
  }),
);
app.use(express.json());
app.use(express.urlencoded({ limit: "4mb" }));
app.use(cookieParser());

app.use("/api/v1/users", userRouter);
app.use("/api/v1/blogs", blogRouter);
app.use("/api/v1/admin",adminRouter)
app.use(errorHandler);
export { app };
