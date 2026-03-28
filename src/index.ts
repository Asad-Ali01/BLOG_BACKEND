import "dotenv/config"
import { connectDb } from "./config/db";
import { app } from "./app";

const port = process.env.PORT || 8000;
connectDb() 
.then(() => {
    app.listen(port,() => {
        console.log("Server is running on port :",port);
    })
})
.catch((err) => {
    console.log("MONGODB connection failed: ",err);
})
 
