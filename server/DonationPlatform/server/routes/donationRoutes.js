const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const {
  createDonation,
  getMyDonations,
  getAvailableDonations,
  getNgoClaims,
  updateDonationStatus,
  deleteDonation,
} = require("../controllers/donationController");

router.post("/", authMiddleware, upload.single("image"), createDonation);
router.get("/mine", authMiddleware, getMyDonations);
router.get("/available", authMiddleware, getAvailableDonations);
router.get("/ngo", authMiddleware, getNgoClaims);
router.patch("/:id/status", authMiddleware, updateDonationStatus);
router.delete("/:id", authMiddleware, deleteDonation);

module.exports = router;
