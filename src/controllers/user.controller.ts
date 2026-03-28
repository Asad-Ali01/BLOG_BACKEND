import { User } from "../models/user.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";
import { Types } from "mongoose";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary";
import jwt, { JwtPayload } from "jsonwebtoken";
const cookieOption = {
  httpOnly: true,
  secure: true,
};
const generateAccessAndRefreshToken = async (
  userId: string | Types.ObjectId,
) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "Failed to find user");
    }
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while genertaing access and refresh token",
    );
  }
};

const registerUser = asyncHandler(async (req, res) => {
  const { username, password, confirmPassword } = req.body;
  if (
    [username, password, confirmPassword].some((field) => field?.trim() === "")
  ) {
    throw new ApiError(400, "All fields are required");
  }

  if (password !== confirmPassword) {
    throw new ApiError(400, "Password and confirmPassword must match");
  }

  const existedUser = await User.findOne({ username });

  if (existedUser) {
    throw new ApiError(400, "Username already exists");
  }
  let avatarData;
  if (req.file) {
    avatarData = await uploadOnCloudinary(req.file);
  }
  const user = await User.create({
    username,
    password,
   avatar: avatarData
  ? { url: avatarData.url, public_id: avatarData.public_id }
  : undefined,
  });
  const createdUser = await User.findById(user._id).select("-password");

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong when registering the user");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    createdUser._id,
  );
  return res
    .status(201)
    .cookie("accessToken", accessToken, cookieOption)
    .cookie("refreshToken", refreshToken, cookieOption)
    .json(
      new ApiResponse(
        201,
        { user: createdUser, accessToken },
        "User created successfully",
      ),
    );
});

const loginUser = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username?.trim() || !password?.trim()) {
    throw new ApiError(400, "All fields are required");
  }
  const user = await User.findOne({ username });

  if (!user) {
    throw new ApiError(404, "User does not exist");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(400, "Incorrect username or password");
  }

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOption)
    .cookie("refreshToken", refreshToken, cookieOption)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
        },
        "Login successful",
      ),
    );
});

const editUserName = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { username } = req.body;

  if (!username?.trim()) {
    throw new ApiError(400, "Username is required");
  }
  const currentUser = await User.findById(userId)
  if(!currentUser){
    throw new ApiError(404,"User not found")
  }
  if(currentUser.username === username){
    throw new ApiError(400,"Nothing to update");
  }

  const usernameExist = await User.findOne({username});
  if(usernameExist){
    throw new ApiError(409,"Username already taken")
  }
  currentUser.username = username;
  await currentUser.save();
  const updatedUser = await User.findById(userId).select("-password -refreshToken");
  if (!updatedUser) {
    throw new ApiError(500, "Failed to update");
  }
  return res
    .status(200)
    .json(new ApiResponse(200, {user:updatedUser}, "Username updated successfully"));
});

const editUserPassword = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  const { oldPassword, newPassword, confirmPassword } = req.body;

  if (
   ![oldPassword, newPassword, confirmPassword].every(Boolean)
  ) {
    throw new ApiError(400, "All fields are required");
  }
  
 const user = await User.findById(userId);
  if(!user){
    throw new ApiError(404,"User not found");
  }
  const isSameAsCurrentPassword = await user.isPasswordCorrect(newPassword);
  if (isSameAsCurrentPassword) {
    throw new ApiError(400,"New password and old password must be different")
  }
  if (newPassword !== confirmPassword) {
    throw new ApiError(400, "New password and confirmPassword must match");
  }
  const isMatch = await user.isPasswordCorrect(oldPassword);
  if(!isMatch){
    throw new ApiError(401,"Old password is incorrect");
  }
  user.password = newPassword;
  user.refreshToken = undefined;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password updated successfully"));
});

const editAvatar = asyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!req.file) {
    throw new ApiError(400, "Please upload a file to update");
  }
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(400, "User do not exist");
  }

  if(user.avatar?.public_id){

    await deleteFromCloudinary(user.avatar.public_id);
  }

  const avatar = await uploadOnCloudinary(req.file);
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    {
      avatar: {
        url: avatar?.url,
        public_id: avatar?.public_id,
      },
    },
    {
      new: true,
    },
  ).select("-password -refreshToken");
  if (!updatedUser) {
    throw new ApiError(500, "Failed to update avatar");
  }
  return res
    .status(200)
    .json(
      new ApiResponse(200, {user:updatedUser}, "User avatar updated successfully"),
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, "Unauthorized user");
  }
  await User.findOneAndUpdate(
    { _id: req.user._id },
    {
      $unset: {
        refreshToken: "",
      },
    },
    {
      new: true,
    },
  );

  res
    .status(200)
    .clearCookie("accessToken", cookieOption)
    .clearCookie("refreshToken", cookieOption)
    .json(new ApiResponse(200, {}, "Logout successful"));
});

const refreshToken = asyncHandler(async (req, res) => {
  const refreshtoken = req.cookies?.refreshToken;
  if (!refreshtoken) {
    throw new ApiError(401, "No refresh token found");
  }
  if (!process.env.REFRESH_TOKEN_SECRET) {
    throw new ApiError(500, "Failed to reload refresh token secret from env");
  }
  try {
    const decoded = jwt.verify(
      refreshtoken,
      process.env.REFRESH_TOKEN_SECRET,
    ) as JwtPayload;
  
    const user = await User.findOne({_id:decoded._id,refreshToken:refreshtoken}).select("-password -refreshToken");
  
    if (!user) {
      throw new ApiError(400, "Invalid refresh token");
    }
    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
      user._id,
    );
  
    return res
      .status(200)
      .cookie("accessToken", accessToken, cookieOption)
      .cookie("refreshToken", refreshToken, cookieOption)
      .json(
        new ApiResponse(
          200,
          { user, accessToken },
          "AccessToken refreshed successfully",
        ),
      );
  } catch (error:any) {
    if(error.name == "TokenExpiredError"){
      throw new ApiError(401,"Token is expired")
    }
    throw new ApiError(401,"Invalid refresh token")
  }
});


export {
  registerUser,
  loginUser,
  editUserName,
  editUserPassword,
  editAvatar,
  refreshToken,
  logoutUser,
};
