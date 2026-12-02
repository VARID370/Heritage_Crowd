const mongoose = require('mongoose');

const guideSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Guide full name is required'],
      trim: true,
    },
    badgeId: {
      type: String,
      required: [true, 'Official guide badge ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Guide contact phone number is required'],
      trim: true,
    },
    languages: {
      type: [String],
      default: ['English', 'Hindi'],
    },
    specialty: {
      type: String,
      trim: true,
      default: 'Heritage Architecture & Historical Storytelling',
    },
    experienceYears: {
      type: Number,
      default: 5,
      min: 0,
    },
    siteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BookableSite',
      required: [true, 'Monument site assignment is required'],
      index: true,
    },
    meetingPoint: {
      type: String,
      trim: true,
      default: 'Main Ticket Verification Gate',
    },
    tourFee: {
      type: Number,
      default: 0,
      min: [0, 'Tour fee cannot be negative'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Guide', guideSchema);
