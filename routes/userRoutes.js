const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const bcrypt = require("bcryptjs");
const User = require("../models/userModel");
const fs = require("fs"); // Import the file system module

// --------------------- Existing Routes ---------------------

// Forgot Password (simulation only)
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: `Password reset link sent to ${email}` });
  } catch (err) {
    res.status(500).json({ message: "Error processing forgot password" });
  }
});

// Change Password
router.post("/change-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body; // Removed oldPassword as it's not sent from frontend
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Hashing the new password before saving
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Error in /change-password:", err);
    res.status(500).json({ message: "Error changing password" });
  }
});

// Update Name
router.post("/update-name", async (req, res) => {
  try {
    const { email, name } = req.body;
    const user = await User.findOneAndUpdate(
      { email },
      { name },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "Name updated successfully", name: user.name });
  } catch (err) {
    res.status(500).json({ message: "Error updating name" });
  }
});

// Update Profile Picture
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

router.post(
  "/update-profile-pic",
  upload.single("profilePic"),
  async (req, res) => {
    try {
      const { email } = req.body;
      if (!req.file)
        return res.status(400).json({ message: "No file uploaded" });

      const filePath = `/uploads/${req.file.filename}`;

      // Find the user and update the profilePic field
      const user = await User.findOneAndUpdate(
        { email },
        { profilePic: filePath },
        { new: true }
      );

      if (!user) return res.status(404).json({ message: "User not found" });

      // **Fix: Return the full URL to the frontend**
      const fullUrl = `${req.protocol}://${req.get("host")}${filePath}`;
      res.json({
        message: "Profile picture updated successfully",
        profilePicUrl: fullUrl, // <-- Changed field name to match frontend
      });
    } catch (err) {
      console.error("Error in /update-profile-pic:", err);
      res.status(500).json({ message: "Error updating profile picture" });
    }
  }
);

// --------------------- New Routes ---------------------

// NEW: Remove Profile Picture Route
router.post("/remove-profile-pic", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const oldPicPath = user.profilePic;

    // Remove the file from the server's uploads folder
    if (oldPicPath) {
      const fullPath = path.join(__dirname, "..", oldPicPath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    // Update the user document to remove the profile picture path
    user.profilePic = undefined;
    await user.save();

    res.json({ message: "Profile picture removed successfully" });
  } catch (err) {
    console.error("Error in /remove-profile-pic:", err);
    res.status(500).json({ message: "Failed to remove profile photo" });
  }
});

// Logout (clears session or token)
router.post("/logout", (req, res) => {
  try {
    req.session?.destroy(() => {
      res.clearCookie("token");
      res.json({ message: "Logged out successfully" });
    });
  } catch (err) {
    res.status(500).json({ message: "Error logging out" });
  }
});

// Save Dark Mode Preference
router.post("/update-theme", async (req, res) => {
  try {
    const { email, darkMode } = req.body;
    const user = await User.findOneAndUpdate(
      { email },
      { darkMode },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      message: "Theme updated successfully",
      darkMode: user.darkMode,
    });
  } catch (err) {
    res.status(500).json({ message: "Error updating theme" });
  }
});

// Fetch Profile Data
router.get("/profile/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email }).select(
      "-password"
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Error fetching profile" });
  }
});

module.exports = router;
