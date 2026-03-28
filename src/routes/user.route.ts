import { Router } from "express";
import { registerUser,loginUser,editUserName,editAvatar,editUserPassword,refreshToken,logoutUser } from "../controllers/user.controller";
import { verifyJWT } from "../middleware/auth.middleware";
import { upload } from "../middleware/multer.middleware";
const router = Router();

router.route("/register").post(upload.single('avatar'),registerUser);
router.route("/login").post(loginUser);


// protected route

router.route("/logout").post(verifyJWT,logoutUser);
router.route('/update-user-name').patch(verifyJWT,editUserName);
router.route('/update-user-password').patch(verifyJWT,editUserPassword);
router.route('/update-user-avatar').patch(verifyJWT,upload.single('avatar'),editAvatar);
router.route('/refresh-token').post(refreshToken);



export default router