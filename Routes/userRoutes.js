const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../model/User");
const authenticate = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

const router = express.Router();

// ✅ Configure multer for avatar uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"));
    }
  }
});

// ✅ Get user profile
router.get("/:id", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    
    return res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
      user: user.user,
    });
  } catch (error) {
    console.error("Get user error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// ✅ Update profile (username, email)
router.patch("/profile/:id", authenticate, async (req, res) => {
  try {
    const { username, email } = req.body;

    // Verify user is updating their own profile
    if (req.user.id !== req.params.id && req.user.id !== req.params.id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Check if email is already in use (except by this user)
    if (email && email !== user.email) {
      const existingEmail = await User.findOne({ 
        email: email.toLowerCase(),
        _id: { $ne: req.params.id }
      });
      if (existingEmail) {
        return res.status(409).json({ message: "Email already in use" });
      }
    }

    if (username) user.username = username;
    if (email) user.email = email.toLowerCase();

    await user.save();

    return res.json({
      message: "Profile updated successfully",
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
      user: user.user,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// ✅ Update password
router.patch("/password/:id", authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Verify user is updating their own password
    if (req.user.id !== req.params.id && req.user.id !== req.params.id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    await user.save();

    return res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Update password error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// ✅ Update avatar
router.patch("/avatar/:id", authenticate, upload.single("avatar"), async (req, res) => {
  try {
    // Verify user is updating their own avatar
    if (req.user.id !== req.params.id && req.user.id !== req.params.id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!req.file) {
      return res.status(400).json({ message: "No image file provided" });
    }

    // Store the file path
    user.avatar = `/uploads/${req.file.filename}`;

    await user.save();

    return res.json({
      message: "Avatar updated successfully",
      id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
      user: user.user,
    });
  } catch (error) {
    console.error("Update avatar error:", error);
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: "File too large. Maximum size is 5MB." });
      }
    }
    return res.status(500).json({ message: "Server error" });
  }
});

// ✅ Delete account
router.delete("/:id", authenticate, async (req, res) => {
  try {
    // Verify user is deleting their own account
    if (req.user.id !== req.params.id && req.user.id !== req.params.id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({ message: "Account deleted successfully" });
  } catch (error) {
    console.error("Delete account error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
