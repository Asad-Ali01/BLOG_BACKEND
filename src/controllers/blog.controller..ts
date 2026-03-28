import { Blog } from "../models/blog.model";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { asyncHandler } from "../utils/asyncHandler";

interface IBlogUpdate {
  title?: string;
  content?: string;
  status?: "draft" | "published";
}

const createBlog = asyncHandler(async (req, res) => {
  const { title, content, status } = req.body;

  if ([title, content, status].some((field) => !field?.trim())) {
    throw new ApiError(400, "All fields are required");
  }
  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized to create blog");
  }
  const newBlog = await Blog.create({
    title,
    content,
    status,
    author: req.user?._id,
  });

  await newBlog.populate("author", "username avatar");
  return res
    .status(201)
    .json(new ApiResponse(201, newBlog, "Blog created successfully"));
});

const editBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, content, status } = req.body;
  console.log("Req body: ", req.body, " Req params: ", req.params);
  if (!id) {
    throw new ApiError(400, "Blog id is required");
  }
  if ([title, content, status].every((field) => !field)) {
    throw new ApiError(400, "Nothing to update");
  }
  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized to edit blog");
  }
  const updatedData: IBlogUpdate = {};
  if (title?.trim()) updatedData.title = title?.trim();
  if (content?.trim()) updatedData.content = content?.trim();
  if (status) updatedData.status = status;
  const updatedBlog = await Blog.findOneAndUpdate(
    { _id: id, author: req.user?._id },
    updatedData,
    { new: true },
  );
  if (!updatedBlog) {
    throw new ApiError(404, "Blog not found or unauthorized");
  }
  return res
    .status(200)
    .json(new ApiResponse(200, updatedBlog, "Blog updated successfully"));
});

const deleteBlog = asyncHandler(async (req, res) => {
  const { id } = req.params;
  console.log(req.user);
  if (!id) {
    throw new ApiError(400, "BlogId is required");
  }
  if (!req.user?._id ) {
    throw new ApiError(401, "Unauthorized to delete blog");
  }
  const blog = await Blog.findById(id);
  if(!blog){
    throw new ApiError(404,"Blog not found");
  }
  if(
    blog.author.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ){
    throw new ApiError(401, "Unauthorized to delete blog"); 
  }
 
  await blog.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Blog deleted successfully"));
});
// Get blog By id
const getBlogById = asyncHandler(async(req,res) => {
  const {id} = req.params;
  if(!id){
    return res.status(400).json(new ApiError(400,"Blog id is required"))
  }
  const blog  = await Blog.findById(id).populate("author","avatar username");
  if(!blog){
   return res.status(404).json(new ApiError(404,"Blog not found"));
  }

  res.status(200).json(new ApiResponse(200,blog,"Blog fetched successfully"));

})
const showMyAllBlogs = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  
  const skip = (page - 1) * limit;
  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized to see blogs");
  }
    const userId = req.user._id;
    const filter = {author: userId}
  const [userAllBlogs,total] = await Promise.all([
    Blog.find(filter).populate(
    "author",
    "username avatar",
  )
  .sort({createdAt:-1})
  .skip(skip)
  .limit(limit)
  .lean(),
  Blog.countDocuments(filter)])
  return res
    .status(200)
    .json(new ApiResponse(200, {blogs: userAllBlogs,page,total,hasMore: page * limit < total}, "All blogs fetched successfully"));
});

const getAllBlogs = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 5

  const skip = (page - 1) * limit;
  
  const [blogs,total] = await Promise.all([
    Blog.find()
    .populate("author","avatar username")
    .skip(skip)
    .limit(limit)
    .lean(),
    Blog.countDocuments()
  ])

  res.status(200).json(new ApiResponse(200, {blogs,page,total,hasMore: page * limit < total}, "All blogs fetched"));
});

export { createBlog,getBlogById, editBlog, deleteBlog, showMyAllBlogs, getAllBlogs };
