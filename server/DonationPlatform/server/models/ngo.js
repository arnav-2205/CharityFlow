const mongoose = require("mongoose");

const ngoSchema = new mongoose.Schema({
    organizationName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    address: { type: String, required: true },
    role: { type: String, default: "ngo" },
});

module.exports = mongoose.model("NGO", ngoSchema);
