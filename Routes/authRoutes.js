const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../model/User");
const authenticate = require("../middleware/authMiddleware");

const router = express.Router();

// Register endpoint
router.post("/register", async (req, res) => {
  try {
    const { name, email, userName, password, role } = req.body;

    if (!name || !email || !userName || !password || !role) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    const normalizedEmail = email.trim();
    const existingUser = await User.findOne({ email: { $regex: new RegExp(`^${normalizedEmail}$`, "i") } });
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email: normalizedEmail,
      user: userName,
      password: hashedPassword,
      role,
    });

    await user.save();

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || "secretkey", {
      expiresIn: "3d",
    });

    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username || user.user,
        avatar: user.avatar,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("/register error", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.trim();
    const user = await User.findOne({ email: { $regex: new RegExp(`^${normalizedEmail}$`, "i") } });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Wrong password" });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || "secretkey", {
      expiresIn: "3d",
    });

    return res.json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username || user.user,
        avatar: user.avatar,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("/login error", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// Protected profile endpoint
router.get("/profile", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) {
    console.error("/profile error", error);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
