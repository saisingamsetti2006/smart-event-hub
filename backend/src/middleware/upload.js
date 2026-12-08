import multer from 'multer';

// Use memory storage to process file buffers for Cloudinary or local disk saving
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error('Invalid image format. Only JPEG, PNG, and WebP images are permitted (max 5MB).'),
      false
    );
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter,
});

export const uploadPoster = upload;

export const uploadEventMedia = upload.fields([
  { name: 'poster', maxCount: 1 },
  { name: 'paymentQr', maxCount: 1 },
]);

export const uploadPaymentScreenshot = upload.single('paymentScreenshot');
