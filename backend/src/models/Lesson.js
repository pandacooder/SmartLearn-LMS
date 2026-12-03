const mongoose = require('mongoose');

const lessonResourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    fileUrl: { type: String, required: true, trim: true },
    fileType: { type: String, default: 'PDF' },
  },
  { _id: true }
);

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: [140, 'Lesson title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    videoUrl: {
      type: String,
      required: [true, 'Video URL or uploaded video is required'],
      trim: true,
    },
    durationMinutes: {
      type: Number,
      default: 10,
      min: [1, 'Duration must be at least 1 minute'],
    },
    order: {
      type: Number,
      default: 1,
      min: 1,
    },
    resources: [lessonResourceSchema],
    isFreePreview: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Lesson', lessonSchema);
