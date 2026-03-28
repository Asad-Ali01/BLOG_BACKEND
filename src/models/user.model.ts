import mongoose, { Schema, Document, Model } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { ApiError } from "../utils/ApiError";

interface IAvatar {
  url: string;
  public_id: string;
}

interface IUser extends Document {
  username: string;
  password: string;
  avatar?: IAvatar;
  refreshToken?: string;
  role: "admin" | "user";
  // Methods
  isPasswordCorrect(password: string): Promise<boolean>;
  generateRefreshToken(): string;
  generateAccessToken(): string;
}
const avatarSchema = new Schema<IAvatar>({
  url: {
    type: String,
    required: [true, "Url is required"],
  },
  public_id: {
    type: String,
    required: [true, "Public id is required"],
  },
});
const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    role:{
      type:String,
      enum:["user","admin"],
      default:"user"
    },
    avatar: {
      type: avatarSchema,
    },
    refreshToken: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);
// userSchema.index({username:"text"})
userSchema.pre<IUser>("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password: string) {
  return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function () {
    if (!process.env.ACCESS_TOKEN_SECRET) throw new ApiError(500, "ACCESS_TOKEN_SECRET missing");
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.ACCESS_TOKEN_SECRET!,
    {
      expiresIn: "1h",
    },
  );
};

userSchema.methods.generateRefreshToken = function () {
    if (!process.env.REFRESH_TOKEN_SECRET) throw new ApiError(500, "REFRESH_TOKEN_SECRET missing");
    console.log("Refresh token: ", process.env.REFRESH_TOKEN_SECRET);
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: "7d",
    },
  );
};

export const User:Model<IUser> = mongoose.model<IUser>("User", userSchema);
