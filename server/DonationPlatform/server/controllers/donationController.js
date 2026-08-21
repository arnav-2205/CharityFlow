const Donation = require("../models/donation");
const User = require("../models/user");

function parseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return String(raw)
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

// POST /api/donations  (donor, multipart)
exports.createDonation = async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ msg: "Only donors can submit donations" });
    }

    const { name, description, category, tags, location } = req.body;
    if (!name || !description) {
      return res.status(400).json({ msg: "Name and description are required" });
    }

    let finalLocation = (location || "").trim();
    if (!finalLocation) {
      const donor = await User.findById(req.user.id);
      finalLocation = donor ? donor.dropOffLocation : "";
    }
    if (!finalLocation) {
      return res.status(400).json({ msg: "Location is required" });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const donation = await Donation.create({
      name: name.trim(),
      description: description.trim(),
      category: category || "other",
      tags: parseTags(tags),
      imageUrl,
      location: finalLocation,
      donor: req.user.id,
      status: "pending",
    });

    return res.status(201).json({ msg: "Donation submitted", donation });
  } catch (err) {
    console.error("createDonation error:", err);
    return res.status(500).json({ msg: err.message });
  }
};

// GET /api/donations/mine  (donor)
exports.getMyDonations = async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ msg: "Only donors can view their donations" });
    }
    const donations = await Donation.find({ donor: req.user.id })
      .populate("claimedBy", "organizationName email phone address")
      .sort({ createdAt: -1 });
    return res.json(donations);
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
};

// GET /api/donations/available  (ngo) – unclaimed pending items, optional filters
exports.getAvailableDonations = async (req, res) => {
  try {
    if (req.user.role !== "ngo") {
      return res.status(403).json({ msg: "Only NGOs can view available donations" });
    }

    const { category, location, tag } = req.query;
    const filter = { status: "pending", claimedBy: null };
    if (category) filter.category = category;
    if (location) filter.location = new RegExp(location, "i");
    if (tag) filter.tags = tag.toLowerCase();

    const donations = await Donation.find(filter)
      .populate("donor", "name email phone dropOffLocation")
      .sort({ createdAt: -1 });
    return res.json(donations);
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
};

// GET /api/donations/ngo  (ngo) – things this NGO has claimed
exports.getNgoClaims = async (req, res) => {
  try {
    if (req.user.role !== "ngo") {
      return res.status(403).json({ msg: "NGOs only" });
    }
    const donations = await Donation.find({ claimedBy: req.user.id })
      .populate("donor", "name email phone dropOffLocation")
      .sort({ updatedAt: -1 });
    return res.json(donations);
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
};

// PATCH /api/donations/:id/claim  (ngo) – accept / reject / complete
exports.updateDonationStatus = async (req, res) => {
  try {
    if (req.user.role !== "ngo") {
      return res.status(403).json({ msg: "NGOs only" });
    }

    const { status, notes } = req.body;
    const allowed = ["accepted", "rejected", "completed"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ msg: "Invalid status" });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ msg: "Donation not found" });

    // Claim rules:
    // - pending + accepted => this NGO claims it
    // - rejected is allowed only by the claiming NGO or while pending
    // - completed requires that this NGO claimed it
    if (donation.status === "completed") {
      return res.status(400).json({ msg: "Donation already completed" });
    }

    if (status === "accepted") {
      if (donation.claimedBy && String(donation.claimedBy) !== req.user.id) {
        return res
          .status(400)
          .json({ msg: "Donation already claimed by another NGO" });
      }
      donation.claimedBy = req.user.id;
      donation.status = "accepted";
    } else if (status === "completed") {
      if (!donation.claimedBy || String(donation.claimedBy) !== req.user.id) {
        return res
          .status(400)
          .json({ msg: "You must accept a donation before completing it" });
      }
      donation.status = "completed";
    } else if (status === "rejected") {
      if (donation.claimedBy && String(donation.claimedBy) !== req.user.id) {
        return res
          .status(400)
          .json({ msg: "Another NGO has claimed this item" });
      }
      donation.claimedBy = null;
      donation.status = "rejected";
    }

    if (typeof notes === "string") donation.notes = notes;
    await donation.save();

    await donation.populate("donor", "name email phone dropOffLocation");
    return res.json({ msg: `Donation ${donation.status}`, donation });
  } catch (err) {
    console.error("updateDonationStatus error:", err);
    return res.status(500).json({ msg: err.message });
  }
};

// DELETE /api/donations/:id  (donor – only if still pending)
exports.deleteDonation = async (req, res) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ msg: "Donors only" });
    }
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ msg: "Donation not found" });
    if (String(donation.donor) !== req.user.id) {
      return res.status(403).json({ msg: "Not your donation" });
    }
    if (donation.status !== "pending") {
      return res
        .status(400)
        .json({ msg: "Cannot delete a donation that has been actioned" });
    }
    await donation.deleteOne();
    return res.json({ msg: "Donation deleted" });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
};
