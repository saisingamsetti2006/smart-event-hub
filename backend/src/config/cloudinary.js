import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('[Storage] Cloudinary configured successfully.');
} else {
  console.log('[Storage] Cloudinary credentials not detected in .env. Using local uploads fallback directory (/uploads).');
}

/**
 * Upload an image buffer to Cloudinary or fallback to local disk
 * @param {Express.Multer.File} file 
 * @param {string} folder 
 * @param {string} prefix 
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadImage = async (file, folder = 'smart_event_hub/posters', prefix = 'img') => {
  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [
            { quality: 'auto:good' },
            { fetch_format: 'auto' }
          ]
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      uploadStream.end(file.buffer);
    });
  }

  // Local fallback: Save to public/uploads directory
  const uploadsDir = path.resolve('public/uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const ext = path.extname(file.originalname) || '.png';
  const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
  const filePath = path.join(uploadsDir, fileName);

  await fs.promises.writeFile(filePath, file.buffer);

  return {
    url: `/uploads/${fileName}`,
    publicId: `local_${fileName}`,
  };
};

export const uploadPosterImage = (file) => uploadImage(file, 'smart_event_hub/posters', 'poster');
export const uploadPaymentQrImage = (file) => uploadImage(file, 'smart_event_hub/payment_qrs', 'payqr');
export const uploadPaymentProofImage = (file) => uploadImage(file, 'smart_event_hub/payment_proofs', 'proof');

/**
 * Delete image by publicId from Cloudinary or local disk
 * @param {string} publicId 
 */
export const deleteImage = async (publicId) => {
  if (!publicId) return;

  if (isCloudinaryConfigured && !publicId.startsWith('local_')) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.warn(`[Cloudinary Warning] Could not delete image ${publicId}:`, err.message);
    }
  } else if (publicId.startsWith('local_')) {
    const fileName = publicId.replace('local_', '');
    const filePath = path.resolve('public/uploads', fileName);
    if (fs.existsSync(filePath)) {
      try {
        await fs.promises.unlink(filePath);
      } catch (err) {
        console.warn(`[Local Storage Warning] Could not delete local file ${filePath}:`, err.message);
      }
    }
  }
};

export const deletePosterImage = deleteImage;

export { cloudinary, isCloudinaryConfigured };
