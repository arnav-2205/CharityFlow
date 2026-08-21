const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const NGO = require("../models/ngo");

function signToken(account, role) {
  return jwt.sign(
    { id: account._id, role, email: account.email },
    process.env.JWT_SECRET || "yoursecretkey",
    { expiresIn: "7d" }
  );
}

function sanitizeUser(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.password;
  return obj;
}

exports.registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, dropOffLocation } = req.body;

    if (!name || !email || !phone || !password || !dropOffLocation) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ msg: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashed,
      dropOffLocation: dropOffLocation.trim(),
      role: "user",
    });

    const token = signToken(user, "user");
    return res
      .status(201)
      .json({ msg: "Donor registered", token, user: sanitizeUser(user), role: "user" });
  } catch (err) {
    console.error("registerUser error:", err);
    return res.status(500).json({ msg: err.message });
  }
};

exports.registerNGO = async (req, res) => {
  try {
    const { organizationName, email, phone, password, address } = req.body;

    if (!organizationName || !email || !phone || !password || !address) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await NGO.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ msg: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const ngo = await NGO.create({
      organizationName: organizationName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashed,
      address: address.trim(),
      role: "ngo",
    });

    const token = signToken(ngo, "ngo");
    return res
      .status(201)
      .json({ msg: "NGO registered", token, user: sanitizeUser(ngo), role: "ngo" });
  } catch (err) {
    console.error("registerNGO error:", err);
    return res.status(500).json({ msg: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ msg: "Email and password are required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const selectedRole = role === "ngo" ? "ngo" : "user";
    const Model = selectedRole === "ngo" ? NGO : User;

    const account = await Model.findOne({ email: normalizedEmail });
    if (!account) {
      return res.status(400).json({ msg: "No account found for that email/role" });
    }

    const isMatch = await bcrypt.compare(password, account.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    const token = signToken(account, selectedRole);
    return res.json({
      msg: "Login successful",
      token,
      role: selectedRole,
      user: sanitizeUser(account),
    });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ msg: err.message });
  }
};

exports.me = async (req, res) => {
  try {
    const Model = req.user.role === "ngo" ? NGO : User;
    const account = await Model.findById(req.user.id);
    if (!account) return res.status(404).json({ msg: "Account not found" });
    return res.json({ user: sanitizeUser(account), role: req.user.role });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
};
