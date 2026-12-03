const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadsRoot = process.env.VERCEL
  ? path.join(os.tmpdir(), 'smartlearn-uploads')
  : path.resolve(__dirname, '../../uploads');

function createUploader({ subfolder, allowedExtensions, maxSizeMB }) {
  const targetDir = path.join(uploadsRoot, subfolder);
  fs.mkdirSync(targetDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return cb(
        new multer.MulterError(
          'LIMIT_UNEXPECTED_FILE',
          `Unsupported file type (${ext}). Allowed: ${allowedExtensions.join(', ')}`
        )
      );
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  });
}

const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'];
const VIDEO_EXTS = ['.mp4', '.webm', '.ogg', '.mov'];
const DOC_EXTS = ['.pdf', '.doc', '.docx', '.txt', '.ppt', '.pptx', '.zip', '.jpg', '.jpeg', '.png'];

const uploadThumbnail = createUploader({
  subfolder: 'thumbnails',
  allowedExtensions: IMAGE_EXTS,
  maxSizeMB: 5,
});

const uploadAvatar = createUploader({
  subfolder: 'avatars',
  allowedExtensions: IMAGE_EXTS,
  maxSizeMB: 5,
});

const uploadVideo = createUploader({
  subfolder: 'videos',
  allowedExtensions: VIDEO_EXTS,
  maxSizeMB: 100,
});

const uploadResource = createUploader({
  subfolder: 'resources',
  allowedExtensions: DOC_EXTS,
  maxSizeMB: 20,
});

const uploadSubmission = createUploader({
  subfolder: 'submissions',
  allowedExtensions: DOC_EXTS,
  maxSizeMB: 15,
});

// Combined uploader for lessons that may attach both a video file and a PDF resource
const lessonMediaStorage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const folder = file.fieldname === 'video' ? 'videos' : 'resources';
    const targetDir = path.join(uploadsRoot, folder);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const uploadLessonMedia = multer({
  storage: lessonMediaStorage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const valid =
      file.fieldname === 'video' ? VIDEO_EXTS.includes(ext) : DOC_EXTS.includes(ext);
    if (!valid) {
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', `Invalid file extension ${ext}`));
    }
    cb(null, true);
  },
  limits: { fileSize: 100 * 1024 * 1024 },
});

module.exports = {
  uploadThumbnail,
  uploadAvatar,
  uploadVideo,
  uploadResource,
  uploadSubmission,
  uploadLessonMedia,
};
