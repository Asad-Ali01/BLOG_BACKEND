import { Router } from "express";
import {
  createBlog,
  editBlog,
  deleteBlog,
  showMyAllBlogs,
  getAllBlogs,
  getBlogById
} from "../controllers/blog.controller.";
import { verifyJWT } from "../middleware/auth.middleware";
const router = Router();

router.route("/create-blog").post(verifyJWT, createBlog);
router.route("/edit-blog/:id").patch(verifyJWT, editBlog);
router.route("/delete-blog/:id").delete(verifyJWT, deleteBlog);
router.route("/show-my-all-blogs").get(verifyJWT, showMyAllBlogs);
router.route('/get-blog-by-id/:id').get(verifyJWT,getBlogById);
router.route("/get-all-blogs").get(getAllBlogs);


export default router;
