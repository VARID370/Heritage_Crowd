const BookableSite = require('../models/BookableSite');
const TimeSlot = require('../models/TimeSlot');
const Booking = require('../models/Booking');
const Guide = require('../models/Guide');
const { ensureDefaultGuides } = require('../services/guideService');
const { configureSiteSchema, createSlotSchema, guideCreateSchema, assignGuideSchema } = require('../utils/validators');
const { getCrowdLevel } = require('../services/crowdService');
const { formatSlotRange } = require('../utils/qrHelper');

/**
 * Get aggregated crowd management analytics for admin dashboard
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const todayStr = new Date().toISOString().slice(0, 10);

    // 1. Core counters
    const [
      totalSites,
      activeSites,
      totalBookings,
      todayBookings,
      cancelledBookings,
      checkedInBookings,
    ] = await Promise.all([
      BookableSite.countDocuments(),
      BookableSite.countDocuments({ isActive: true }),
      Booking.countDocuments(),
      Booking.countDocuments({ date: todayStr }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.countDocuments({ status: 'checked_in' }),
    ]);

    // 2. Revenue and visitor totals
    const financialStats = await Booking.aggregate([
      {
        $match: { status: { $ne: 'cancelled' } },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalPrice' },
          totalVisitors: { $sum: '$visitorCount' },
        },
      },
    ]);

    const totalRevenue = financialStats[0]?.totalRevenue || 0;
    const totalVisitors = financialStats[0]?.totalVisitors || 0;

    // Today's visitors
    const todayVisitorStats = await Booking.aggregate([
      {
        $match: { date: todayStr, status: { $ne: 'cancelled' } },
      },
      {
        $group: {
          _id: null,
          todayVisitors: { $sum: '$visitorCount' },
          todayRevenue: { $sum: '$totalPrice' },
        },
      },
    ]);

    const todayVisitors = todayVisitorStats[0]?.todayVisitors || 0;
    const todayRevenue = todayVisitorStats[0]?.todayRevenue || 0;

    // 3. Today's slots crowd utilization analysis
    const todaySlots = await TimeSlot.find({ date: todayStr, isActive: true })
      .populate('siteId', 'name city state')
      .sort({ startTime: 1 })
      .lean();

    const crowdAnalysis = todaySlots.map((slot) => {
      const remainingCapacity = Math.max(0, slot.capacity - slot.bookedVisitors);
      const crowd = getCrowdLevel(slot.bookedVisitors, slot.capacity);

      return {
        id: slot._id,
        siteName: slot.siteId ? slot.siteId.name : 'Unknown Site',
        city: slot.siteId ? slot.siteId.city : '',
        startTime: slot.startTime,
        endTime: slot.endTime,
        slotTime: formatSlotRange(slot.startTime, slot.endTime),
        capacity: slot.capacity,
        bookedVisitors: slot.bookedVisitors,
        remainingCapacity,
        utilizationPercent: crowd.percent,
        crowdLevel: crowd.level,
        crowdLabel: crowd.label,
        crowdColor: crowd.color,
      };
    });

    // 4. Site-wise booking volume for Recharts
    const siteVolume = await Booking.aggregate([
      {
        $match: { status: { $ne: 'cancelled' } },
      },
      {
        $group: {
          _id: '$siteId',
          bookingCount: { $sum: 1 },
          visitorCount: { $sum: '$visitorCount' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      {
        $lookup: {
          from: 'bookablesites',
          localField: '_id',
          foreignField: '_id',
          as: 'site',
        },
      },
      {
        $unwind: '$site',
      },
      {
        $project: {
          siteId: '$_id',
          name: '$site.name',
          bookingCount: 1,
          visitorCount: 1,
          revenue: 1,
        },
      },
      {
        $sort: { visitorCount: -1 },
      },
    ]);

    // 5. Overall today's capacity utilization summary
    const overallTodayCapacity = todaySlots.reduce((sum, s) => sum + s.capacity, 0);
    const overallTodayBooked = todaySlots.reduce((sum, s) => sum + s.bookedVisitors, 0);
    const overallTodayCrowd = getCrowdLevel(overallTodayBooked, overallTodayCapacity);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalSites,
          activeSites,
          totalBookings,
          todayBookings,
          cancelledBookings,
          checkedInBookings,
          totalRevenue,
          totalVisitors,
          todayVisitors,
          todayRevenue,
          overallTodayCapacity,
          overallTodayBooked,
          overallCrowdStatus: overallTodayCrowd,
        },
        crowdAnalysis,
        siteVolume,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Configure or create a bookable heritage site
 */
const configureSite = async (req, res, next) => {
  try {
    const validatedData = configureSiteSchema.parse(req.body);

    const site = await BookableSite.findOneAndUpdate(
      { osmId: validatedData.osmId },
      {
        ...validatedData,
        verifiedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Bookable heritage site configured successfully',
      data: site,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all internally configured bookable sites
 */
const getAllSites = async (req, res, next) => {
  try {
    const sites = await BookableSite.find().sort({ name: 1 }).lean();

    const todayStr = new Date().toISOString().slice(0, 10);

    const enriched = await Promise.all(
      sites.map(async (site) => {
        const slots = await TimeSlot.find({ siteId: site._id, date: todayStr, isActive: true }).lean();
        const totalCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);
        const totalBooked = slots.reduce((sum, s) => sum + s.bookedVisitors, 0);
        const crowd = getCrowdLevel(totalBooked, totalCapacity);

        return {
          ...site,
          todaySlotsCount: slots.length,
          todayCapacity: totalCapacity,
          todayBooked: totalBooked,
          crowdStatus: crowd,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update site configuration without affecting booking history
 */
const updateSite = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { entryFee, crowdCapacityPerSlot, isActive, openingHours, rules, description } = req.body;

    const updates = {};
    if (entryFee !== undefined) updates.entryFee = entryFee;
    if (crowdCapacityPerSlot !== undefined) updates.crowdCapacityPerSlot = crowdCapacityPerSlot;
    if (isActive !== undefined) updates.isActive = isActive;
    if (openingHours !== undefined) updates.openingHours = openingHours;
    if (rules !== undefined) updates.rules = rules;
    if (description !== undefined) updates.description = description;

    const updatedSite = await BookableSite.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updatedSite) {
      return res.status(404).json({
        success: false,
        message: 'Bookable site not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Site configuration updated successfully',
      data: updatedSite,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new slot for a site
 */
const createSlot = async (req, res, next) => {
  try {
    const validatedData = createSlotSchema.parse(req.body);

    const site = await BookableSite.findById(validatedData.siteId);
    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Bookable site not found.',
      });
    }

    const slot = await TimeSlot.create({
      siteId: site._id,
      date: validatedData.date,
      startTime: validatedData.startTime,
      endTime: validatedData.endTime,
      capacity: validatedData.capacity,
    });

    res.status(201).json({
      success: true,
      message: 'Time slot created successfully',
      data: slot,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all bookings across the platform (Admin only)
 */
const getAllBookings = async (req, res, next) => {
  try {
    const { siteId, status, date, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (siteId) query.siteId = siteId;
    if (status) query.status = status;
    if (date) query.date = date;
    if (search) {
      query.$or = [
        { bookingReference: { $regex: search.trim(), $options: 'i' } },
        { visitorName: { $regex: search.trim(), $options: 'i' } },
        { visitorEmail: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('siteId', 'name city state')
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      Booking.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / parseInt(limit, 10)),
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all certified Heritage Guides (Admin only)
 */
const getGuides = async (req, res, next) => {
  try {
    await ensureDefaultGuides();
    const guides = await Guide.find()
      .populate('siteId', 'name city state')
      .sort({ isAvailable: -1, name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: guides.length,
      data: guides,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new certified Heritage Guide (Admin only)
 */
const createGuide = async (req, res, next) => {
  try {
    const validatedData = guideCreateSchema.parse(req.body);

    const site = await BookableSite.findById(validatedData.siteId).lean();
    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Selected monument site not found.',
      });
    }

    const guide = await Guide.create({
      ...validatedData,
      badgeId: validatedData.badgeId.toUpperCase(),
      siteId: site._id,
    });

    const populated = await Guide.findById(guide._id).populate('siteId', 'name city state').lean();

    res.status(201).json({
      success: true,
      message: 'Certified Heritage Guide registered successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle availability or update guide details (Admin only)
 */
const updateGuide = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isAvailable, meetingPoint, tourFee, phone } = req.body;

    const updates = {};
    if (isAvailable !== undefined) updates.isAvailable = Boolean(isAvailable);
    if (meetingPoint !== undefined) updates.meetingPoint = String(meetingPoint).trim();
    if (tourFee !== undefined) updates.tourFee = Number(tourFee);
    if (phone !== undefined) updates.phone = String(phone).trim();

    const guide = await Guide.findByIdAndUpdate(id, updates, { new: true, runValidators: true })
      .populate('siteId', 'name city state')
      .lean();

    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Heritage Guide not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Guide updated successfully',
      data: guide,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Assign or remove a Heritage Guide on a visitor booking (Admin only)
 */
const assignGuideToBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { guideId } = assignGuideSchema.parse(req.body);

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign a guide to a cancelled booking.',
      });
    }

    if (!guideId) {
      booking.needGuide = false;
      booking.guideId = null;
      booking.guideName = '';
      booking.guideBadgeId = '';
      booking.guidePhone = '';
      booking.guideLanguages = [];
      booking.guideMeetingPoint = '';
      await booking.save();

      return res.status(200).json({
        success: true,
        message: 'Guide unassigned from booking.',
        data: booking,
      });
    }

    const guide = await Guide.findById(guideId).lean();
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Heritage Guide not found.',
      });
    }

    if (!guide.isAvailable) {
      return res.status(400).json({
        success: false,
        message: `Guide ${guide.name} is currently marked off duty.`,
      });
    }

    if (!guide.siteId || guide.siteId.toString() !== booking.siteId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cross-monument assignment denied: a guide can only be assigned to bookings at their own monument.',
      });
    }

    booking.needGuide = true;
    booking.guideId = guide._id;
    booking.guideName = guide.name;
    booking.guideBadgeId = guide.badgeId;
    booking.guidePhone = guide.phone;
    booking.guideLanguages = guide.languages || [];
    booking.guideMeetingPoint = guide.meetingPoint || '';
    await booking.save();

    res.status(200).json({
      success: true,
      message: `Guide ${guide.name} assigned to booking ${booking.bookingReference}.`,
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  configureSite,
  getAllSites,
  updateSite,
  createSlot,
  getAllBookings,
  getGuides,
  createGuide,
  updateGuide,
  assignGuideToBooking,
};

