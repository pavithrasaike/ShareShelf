import mongoose from 'mongoose';

export const REQUEST_STATUSES = [
  'Pending',
  'Approved',
  'Rejected',
  'Cancelled',
  'Active',
  'Returned',
  'Overdue',
];

const borrowRequestSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    returnDate: { type: Date, required: [true, 'Expected return date is required'] },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: REQUEST_STATUSES, default: 'Pending' },
    respondedAt: { type: Date },
    returnedAt: { type: Date },
  },
  { timestamps: true }
);

borrowRequestSchema.pre('validate', function validateDates(next) {
  if (this.startDate && this.returnDate && this.returnDate <= this.startDate) {
    this.invalidate('returnDate', 'Expected return date must be after start date');
  }
  next();
});

borrowRequestSchema.index({ borrower: 1, createdAt: -1 });
borrowRequestSchema.index({ owner: 1, status: 1, createdAt: -1 });
borrowRequestSchema.index({ item: 1, status: 1, startDate: 1, returnDate: 1 });
// Database-level guard: a borrower can hold only one pending request per item.
borrowRequestSchema.index(
  { borrower: 1, item: 1 },
  { unique: true, partialFilterExpression: { status: 'Pending' } }
);

export default mongoose.model('BorrowRequest', borrowRequestSchema);
