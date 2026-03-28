import {v2 as cloudinary} from 'cloudinary';
import { ApiError } from './ApiError';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})

const uploadOnCloudinary = async (file:Express.Multer.File) => {
    try {
        if(!file) return null;
       const base64 = file.buffer.toString("base64");
       const dataUri = `data:${file.mimetype};base64,${base64}`;
       const result = await cloudinary.uploader.upload(dataUri,{
        folder:"avatar",
        resource_type:"image"
       })
        return {
            url:result.secure_url,
            public_id:result.public_id
        };
    } catch (error) {
       console.log("Cloudinary error: ", error);
       throw error;
    }
}

const deleteFromCloudinary = async(public_id:string) => {
    if(!public_id) return;
    try {
      const res =  await cloudinary.uploader.destroy(public_id,{
            invalidate:true
        })
        return res;
    } catch (error) {
        console.error("Failed to delete file from cloudinary: ",error);
        throw new ApiError(500,"Failed to delete file from cloudinary")
    } 
}

export {uploadOnCloudinary,deleteFromCloudinary};