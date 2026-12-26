const express = require("express");
const cors = require("cors");
require("dotenv").config();
const pool = require("./config/db");
const verifyToken = require("./middleware/authMiddleware");
const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const multer = require("multer");
const { isAdminRole, getS3Key } = require("./helpers");
const logger = require("./config/logger");
const routes = require("./routes");

const app = express();
app.use(cors());
app.use(express.json());
const morgan = require("morgan");
app.use(morgan(":method :url :status :response-time ms - :res[content-length]", {
  stream: { write: (message) => logger.http(message.trim()) },
}));

const s3 = require("./config/s3");

const upload = multer({ storage: multer.memoryStorage() });
const api = express.Router();







api.post("/vehicles/:id/image", verifyToken, upload.single("image"), async (req,res) => {
  if(!isAdminRole(req.user.role)){
    return res.status(403).json({error: "Only admin can upload images"});
  }
  const {id} = req.params;

  if(!req.file){
    return res.status(400).json({error: "No image file provided"});
  }
  const fileKey =`vehicles/${id}/${Date.now()}-${req.file.originalname}`;

  try{
     const upload = new Upload({
      client: s3,
      params: {
        Bucket: process.env.AWS_S3_BUCKET,
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      },
    });
    await upload.done();
      const imageUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileKey}`;
      

    const result = await pool.query(
      "INSERT INTO vehicle_images (vehicleid, imagepath, ismainimage) VALUES ($1, $2, false) RETURNING *",
      [id, imageUrl]
    );
   logger.info(`Image uploaded: vehicle ${id}, key ${fileKey}, by ${req.user.email}`);
    res.json({message: "Image uploaded successfully", image:result.rows[0]});
  }
  catch(err){
    logger.error("Upload image failed", { vehicleId: id, error: err.message });
    res.status(500).json({error: err.message});
  }
});

api.delete("/vehicles/:id/image/:imageId", verifyToken, async (req, res) =>{
   if(!isAdminRole(req.user.role)){
    logger.warn(`Delete image refused: ${req.user.email} has role ${req.user.role}`);
    return res.status(403).json({error: "Only admin can delete images"});
   }

   const {id, imageId} =req.params;

   try{
    const found = await pool.query(
      "SELECT * FROM vehicle_images WHERE id = $1 AND Vehicleid = $2",
      [imageId, id]
    );
    if(found.rows.length === 0){
      return res.status(404).json({error: "Image not found"});
      
    }
    logger.info(`Deleting image ${imageId} of vehicle ${id} by ${req.user.email}`);
        const key = getS3Key(found.rows[0].imagepath, process.env.AWS_S3_BUCKET, process.env.AWS_REGION);

    // only delete from S3 if the file lives in our bucket
    if (key) {
      await s3.send(new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
      }));
    }
    await pool.query("DELETE FROM vehicle_images WHERE id  = $1" , [imageId]);
    res.json({message: "Image deleted successfully"});
   }catch (err){
    logger.error("Delete image failed", { imageId, vehicleId: id, error: err.message });
    res.status(500).json({error: err.message});
   }
});




app.use("/api/v1", routes);
app.use("/api/v1", api);

app.get("/", (req, res) => {
  res.send("Carslist backend is running");
});

module.exports =app;