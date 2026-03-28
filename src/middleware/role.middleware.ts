import { ApiError } from "../utils/ApiError";
import { Response,Request,NextFunction } from "express";
const authorizeRoles = (...roles:string[]) => {
    return (req: Request,res: Response,next: NextFunction) => {
        if(!req.user || !roles.includes(req.user.role)){
             throw new ApiError(403, "Access denied");
        }
        next();
    }
}

export { authorizeRoles };