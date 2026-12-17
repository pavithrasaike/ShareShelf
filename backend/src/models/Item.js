import mongoose from 'mongoose';

export const CATEGORIES = [
  'Books & Education',
  'Electronics',
  'Tools & Equipment',
  'Sports & Fitness',
  'Home & Kitchen',
  'Gardening',
  'Musical Instruments',
  'Other',
];
export const CONDITIONS = ['Brand New', 'Like New', 'Good', 'Fair'];
export const AVAILABILITY = ['Available', 'Currently Borrowed', 'Unavailable'];
export const MAX_IMAGES = 5;

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [3, 'Item name must be at least 3 characters'],
      maxlength: [120, 'Item name must be 120 characters or fewer'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description must be 2000 characters or fewer'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: { values: CONDITIONS, message: 'Invalid condition' },
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (images) => images.length <= MAX_IMAGES,
        message: `A listing can have at most ${MAX_IMAGES} photos`,
      },
    },
    city: { type: String, required: [true, 'City is required'], trim: true },
    area: { type: String, trim: true, default: '' },
    availability: {
      type: String,
      enum: { values: AVAILABILITY, message: 'Invalid availability' },
      default: 'Available',
    },
    maxBorrowDays: {
      type: Number,
      default: 14,
      min: [1, 'Maximum borrowing duration must be at least 1 day'],
      max: [90, 'Maximum borrowing duration cannot exceed 90 days'],
    },
    lendingInstructions: { type: String, trim: true, maxlength: 1000, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Incremented inside approval transactions so concurrent approvals for the same item conflict.
    lockVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Supports the explore page: filters + newest-first sorting.
itemSchema.index({ city: 1, category: 1, condition: 1, availability: 1, createdAt: -1 });
itemSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('Item', itemSchema);
