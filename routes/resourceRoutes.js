const express = require("express");
const router = express.Router();
const Resource = require("../models/Resource");

// 🔹 GET all study resources
router.get("/", async (req, res) => {
  try {
    const resources = await Resource.find();
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔹 ADD a study resource
router.post("/", async (req, res) => {
  const { title, description, type, link } = req.body;

  // Basic validation (optional)
  if (!title || !description || !type || !link) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const newResource = new Resource({ title, description, type, link });
    const savedResource = await newResource.save();
    // Return the saved resource for frontend to update UI immediately
    res
      .status(201)
      .json({ message: "Resource added", resource: savedResource });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔹 DELETE a study resource
router.delete("/:id", async (req, res) => {
  try {
    const deletedResource = await Resource.findByIdAndDelete(req.params.id);
    if (!deletedResource) {
      return res.status(404).json({ error: "Resource not found" });
    }
    // Return deleted resource info for confirmation
    res.json({ message: "Resource deleted", resource: deletedResource });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
