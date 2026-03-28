import { asyncHandler } from "../utils/asyncHandler";
import { ApiResponse } from "../utils/ApiResponse";
import { User } from "../models/user.model";
import { Blog } from "../models/blog.model";
import { ApiError } from "../utils/ApiError";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary";
import { refreshToken } from "./user.controller";
import mongoose from "mongoose";
type Iavatar = {
  url: string;
  public_id: string;
};
type updatedUserType = {
  username?: string;
  role?: "admin" | "user";
};

const getAllUsers = asyncHandler(async (req, res) => {
  // const page = Number(req.query.page) || 1;
  const rawCursor = req.query.cursor;
  const cursor = typeof rawCursor === "string" && rawCursor.trim() !== "" && rawCursor !== "null" ? rawCursor : null;
  const limit = Number(req.query.limit) || 5
  console.log("Cursor is: ",cursor);
  const rawSearch = req.query.search;
  const search = typeof rawSearch === "string" ? rawSearch.trim() : "";
  const searchLower = search.toLowerCase();
  let matchStage:{_id?: { $gt: mongoose.Types.ObjectId };
  username?: { $regex: string; $options: "i" };} = {};
  if(cursor){
    matchStage._id = { $gt: new mongoose.Types.ObjectId(cursor) }
  }
  if (search) {
    matchStage.username = { $regex: searchLower, $options: "i" } ;
  }

  // Aggregation pipeline
  const users = await User.aggregate([
    // Match (filter)
    {
      $match: matchStage,
    },

    // Add score field
    {
      $addFields: {
        score: {
          $cond: [
            { $eq: [{ $toLower: "$username" }, searchLower] },
            100,
            {
              $cond: [
                {
                  $regexMatch: {
                    input: { $toLower: "$username" },
                    regex: `^${searchLower}`,
                  },
                },
                90,
                {
                  $cond: [
                    {
                      $regexMatch: {
                        input: { $toLower: "$username" },
                        regex: `${searchLower}`,
                      },
                    },
                    50,
                    0,
                  ],
                },
              ],
            },
          ],
        },
      },
    },

    // Sort By descending
    {
      $sort: { score: -1,_id:1}
    },

    {
      $limit:limit
    },
    // Remove sensitive fields

    {
      $project:{
        password:0,
        refreshToken:0
      }
    }
  ]);
  console.log("Users: ",users);
  // Total count
  const total = await User.countDocuments(matchStage);
  const nextCursor = users.length > 0 ? users[users.length - 1]._id : null
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        users,
        total,
        nextCursor
      },
      "Users fetched with search, scoring, sorting and pagination",
    ),
  );
});

const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Delete all blogs posted by this user
  await Blog.deleteMany({ author: id });

  // Delete the user
  const user = await User.findByIdAndDelete(id);

  if (!user) {
    throw new ApiError(404, "Failed to find user");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "User deleted successfully"));
});

const getUserInfo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id) {
    throw new ApiError(400, "User id is requried");
  }
  const user = await User.findById(id).select("-password -refreshToken");
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  return res
    .status(200)
    .json(new ApiResponse(200, user, "User fetched successfully"));
});

const editUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { username, role } = req.body;

  const user = await User.findOne({ username });
  if (user) {
    throw new ApiError(400, "User already exits");
  }
  console.log("Here is username: ", username);
  const updatedData: updatedUserType = {};
  if (username !== undefined) {
    if (!username.trim()) {
      throw new ApiError(400, "Username cannot be empty");
    }
    updatedData.username = username.trim();
  }

  if (role !== undefined) {
    if (role !== "user" && role !== "admin") {
      throw new ApiError(400, "Invalid role");
    }
    updatedData.role = role;
  }

  if (Object.keys(updatedData).length === 0) {
    throw new ApiError(400, "No data provided to update");
  }

  const updatedUser = await User.findByIdAndUpdate(id, updatedData, {
    new: true,
    runValidators: true,
  }).select("-password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(404, "User not found");
  }
  return res
    .status(200)
    .json(new ApiResponse(200, updatedUser, "User updated successfully"));
});

const changeAvatar = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const file = req.file;
  if (!file) {
    throw new ApiError(400, "File is required");
  }
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  if (user.avatar?.public_id) {
    await deleteFromCloudinary(user.avatar.public_id);
  }
  const avatar = await uploadOnCloudinary(file);
  if (!avatar) {
    throw new ApiError(500, "Failed to upload avatar");
  }
  if (!avatar.url || !avatar.public_id) {
    throw new ApiError(500, "Failed to upload avatar");
  }
  user.avatar = {
    url: avatar.url,
    public_id: avatar.public_id,
  };
  await user.save();

  const sanitizedUser = await User.findById(id).select(
    "-password -refreshToken",
  );
  if (!sanitizedUser) {
    throw new ApiError(500, "Failed to fetch updated user");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, sanitizedUser, "User avatar changed successfully"),
    );
});
export { getAllUsers, deleteUser, editUser, getUserInfo, changeAvatar };
