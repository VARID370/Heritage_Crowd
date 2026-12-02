const Guide = require('../models/Guide');
const BookableSite = require('../models/BookableSite');

/**
 * Ensure default ASI-certified Heritage Guides exist in MongoDB,
 * each strictly assigned to a single monument (never cross-monument).
 */
const ensureDefaultGuides = async () => {
  // Remove any legacy unassigned/cross-monument guides from earlier runs
  await Guide.deleteMany({ siteId: null });

  const existingCount = await Guide.countDocuments();
  if (existingCount > 0) {
    return;
  }

  const sites = await BookableSite.find({ isActive: true }).lean();
  const findSiteId = (osmId, namePart) => {
    const match = sites.find(
      (s) =>
        s.osmId === osmId ||
        (namePart && s.name && s.name.toLowerCase().includes(namePart.toLowerCase()))
    );
    return match ? match._id : null;
  };

  const tajId = findSiteId('way/107049449', 'Taj Mahal');
  const redFortId = findSiteId('way/103233860', 'Red Fort');
  const qutbId = findSiteId('node/245647537', 'Qutb Minar');
  const amberId = findSiteId('way/103233861', 'Amber');

  const candidateGuides = [
    tajId && {
      name: 'Raghavendra Singh',
      badgeId: 'ASI-AGRA-101',
      phone: '+91 98110 24501',
      languages: ['English', 'Hindi'],
      specialty: 'Taj Mahal Escort & Mughal Symmetry Walkthrough',
      experienceYears: 8,
      siteId: tajId,
      meetingPoint: 'Taj Mahal Eastern Gate Turnstile Counter',
      tourFee: 0,
      isAvailable: true,
    },
    tajId && {
      name: 'Meera Deshmukh',
      badgeId: 'ASI-AGRA-102',
      phone: '+91 98110 24502',
      languages: ['English', 'Hindi', 'French'],
      specialty: 'Taj Mahal Architecture & Calligraphy Historian Tour',
      experienceYears: 12,
      siteId: tajId,
      meetingPoint: 'Taj Mahal Western Gate VIP Lounge',
      tourFee: 250,
      isAvailable: true,
    },
    redFortId && {
      name: 'Vikramaditya Verma',
      badgeId: 'ASI-DEL-201',
      phone: '+91 98180 31101',
      languages: ['English', 'Hindi'],
      specialty: 'Red Fort Escort & Diwan-i-Khas Orientation',
      experienceYears: 7,
      siteId: redFortId,
      meetingPoint: 'Red Fort Lahore Gate Main Entry Counter',
      tourFee: 0,
      isAvailable: true,
    },
    redFortId && {
      name: 'Ananya Chatterjee',
      badgeId: 'ASI-DEL-202',
      phone: '+91 98180 31102',
      languages: ['English', 'Hindi', 'Bengali'],
      specialty: 'Red Fort Citadel & 1857 Heritage Walk',
      experienceYears: 10,
      siteId: redFortId,
      meetingPoint: 'Red Fort Chhatta Chowk Entrance Arch',
      tourFee: 200,
      isAvailable: true,
    },
    qutbId && {
      name: 'Farhan Qureshi',
      badgeId: 'ASI-QTB-301',
      phone: '+91 98180 42201',
      languages: ['English', 'Hindi', 'Urdu'],
      specialty: 'Qutb Complex Escort, Iron Pillar & Minar History',
      experienceYears: 9,
      siteId: qutbId,
      meetingPoint: 'Qutb Minar Ticket Plaza Gate 1',
      tourFee: 0,
      isAvailable: true,
    },
    amberId && {
      name: 'Maharani Kavita Rathore',
      badgeId: 'ASI-JPR-401',
      phone: '+91 98290 55101',
      languages: ['English', 'Hindi', 'Rajasthani'],
      specialty: 'Amber Fort Escort & Sheesh Mahal Guided Tour',
      experienceYears: 11,
      siteId: amberId,
      meetingPoint: 'Amber Fort Suraj Pol Courtyard Desk',
      tourFee: 0,
      isAvailable: true,
    },
  ].filter(Boolean);

  if (candidateGuides.length === 0) return;

  try {
    await Guide.insertMany(candidateGuides, { ordered: false });
  } catch (err) {
    // Ignore duplicate badgeId races during concurrent cold starts
  }
};

/**
 * Retrieve available guides strictly registered for the given BookableSite
 */
const getGuidesForSite = async (siteId) => {
  await ensureDefaultGuides();
  return Guide.find({ isAvailable: true, siteId })
    .sort({ tourFee: 1, experienceYears: -1 })
    .lean();
};

module.exports = {
  ensureDefaultGuides,
  getGuidesForSite,
};
