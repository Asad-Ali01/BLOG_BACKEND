import { changeAvatar, deleteUser, editUser, getAllUsers, getUserInfo } from "../controllers/admin.controller";

import { Router } from "express";
import { verifyJWT } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import { upload } from "../middleware/multer.middleware";
const router = Router();

router.route('/users').get(verifyJWT,authorizeRoles("admin"),getAllUsers);
router.route('/delete-user/:id').post(verifyJWT,authorizeRoles("admin"),deleteUser);
router.route('/edit-user/:id').patch(verifyJWT,authorizeRoles("admin"),editUser);
router.route('/change-avatar/:id').patch(verifyJWT,authorizeRoles("admin"),upload.single('avatar'),changeAvatar);
router.route('/get-user-info/:id').get(verifyJWT,authorizeRoles("admin"),getUserInfo);
export default router