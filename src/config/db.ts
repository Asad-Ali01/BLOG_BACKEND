import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError";
async function connectDb() {
  const username = process.env.DB_USERNAME;
  const password = process.env.DB_PASSWORD;
  if(!username || !password){
    throw new ApiError(500,"MIssing DB_USERNAME OR DB_PASSWORD in env");
  }
  const encodedusername = encodeURIComponent(username)
  const encodedpassword = encodeURIComponent(password)
  try {
    await mongoose.connect(
      `mongodb+srv://${encodedusername}:${encodedpassword}@blogapp.b359j04.mongodb.net/?appName=${process.env.DB_NAME}`,
    );
    console.log("MONGODB successfully connected");
  } catch (error) {
    console.log("MongoDb connecttion failed ", error);
    process.exit(1);
  }
}

export { connectDb };