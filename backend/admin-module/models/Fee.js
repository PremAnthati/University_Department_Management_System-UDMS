const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  semester: { type: String, required: true },
  year: { type: Number, required: true },
  tuition_fee: { type: Number, required: true, default: 0 },
  lab_fee: { type: Number, required: true, default: 0 },
  library_fee: { type: Number, required: true, default: 0 },
  other_fees: { type: Number, required: true, default: 0 },
  total_amount: { type: Number, required: true },
  pending_amount: { type: Number, required: true, default: 0 },
  paid_amount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'overdue'],
    default: 'pending'
  },
  due_date: { type: Date },
  payment_deadline: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
feeSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

// Index for efficient queries
feeSchema.index({ student: 1, semester: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Fee', feeSchema);