const fs = require('fs');
const path = require('path');
const axios = require("axios");
const FormData = require("form-data");
const Scan = require('../models/Scan');  // ← ADD THIS LINE
const User = require("../models/User");



// Mock disease data for demo
const mockDiseases = [
  {
    disease: {
      name: 'Tomato Late Blight',
      scientificName: 'Phytophthora infestans',
      confidence: 0.92,
      description: 'A devastating disease that affects tomato plants, causing dark brown to black lesions on leaves, stems, and fruit. The disease spreads rapidly in cool, wet conditions.',
    },
    recommendations: [
      'Remove and destroy infected plants immediately',
      'Apply copper-based fungicide to remaining plants',
      'Improve air circulation between plants',
      'Water at the base of plants to keep foliage dry',
      'Consider crop rotation next season',
    ],
    severity: 'high',
    isHealthy: false,
  },
  {
    disease: {
      name: 'Powdery Mildew',
      scientificName: 'Erysiphales',
      confidence: 0.85,
      description: 'A fungal disease that appears as white powdery spots on leaves and stems. Common in warm, dry climates with high humidity at night.',
    },
    recommendations: [
      'Remove affected leaves and dispose of properly',
      'Spray with neem oil or baking soda solution',
      'Ensure proper plant spacing for airflow',
      'Avoid overhead watering',
    ],
    severity: 'medium',
    isHealthy: false,
  },
  {
    disease: {
      name: 'Bacterial Leaf Spot',
      scientificName: 'Xanthomonas campestris',
      confidence: 0.78,
      description: 'A bacterial infection causing small, dark, water-soaked spots on leaves. Can spread rapidly in warm, humid conditions.',
    },
    recommendations: [
      'Remove infected plant parts',
      'Apply copper-based bactericide',
      'Avoid working with plants when wet',
      'Improve drainage and reduce humidity',
    ],
    severity: 'medium',
    isHealthy: false,
  },
  {
    disease: {
      name: 'Early Blight',
      scientificName: 'Alternaria solani',
      confidence: 0.88,
      description: 'A common fungal disease causing dark spots with concentric rings on lower leaves first, then spreading upward.',
    },
    recommendations: [
      'Remove and destroy infected leaves',
      'Apply fungicide containing chlorothalonil',
      'Mulch around plants to prevent soil splash',
      'Ensure proper plant spacing',
    ],
    severity: 'medium',
    isHealthy: false,
  },
  {
    disease: {
      name: 'Healthy Plant',
      scientificName: null,
      confidence: 0.95,
      description: 'Your plant appears to be healthy! Continue with your current care routine to maintain its health.',
    },
    recommendations: [
      'Continue regular watering schedule',
      'Maintain current fertilization routine',
      'Monitor regularly for any changes',
      'Ensure adequate sunlight exposure',
    ],
    severity: 'none',
    isHealthy: true,
  },
];

// Analyze plant image
exports.analyzeImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }

    const imagePath = req.file.path;
    const imageUrl = `/uploads/${req.file.filename}`;
    const phone = req.body.phone || '8978154767'; // ✅ Already there!

    console.log("UPLOAD DEBUG req.file:", req.file);

    console.log(`🌿 Analyzing image: ${imagePath} with ML service...`);

    const axios = require("axios");
    const FormData = require("form-data");
    const fs = require("fs");

    const formData = new FormData();
    formData.append("image", fs.createReadStream(imagePath));
    
    const mlResponse = await axios.post(
      "http://localhost:5001/predict",
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 30000,
      }
    );

    console.log(
      `✅ ML Prediction: ${mlResponse.data.disease.name} (${mlResponse.data.disease.confidence})`
    );

    // 🔥 SAVE TO MONGODB - ONLY REGISTERED USERS
    const user = await User.findOne({ phone });
    if (user) {
      await Scan.create({
        userId: user._id, // ✅ Link to User
        phone, // ✅ Track phone
        imageUrl, // ✅ Image URL
        result: mlResponse.data, // ✅ ML prediction
      });
      console.log(`💾 Scan saved for user: ${phone}`);
    } else {
      console.log(`⏳ Guest scan - not saved: ${phone}`);
    }

    res.json({
      success: true,
      imageUrl,
      ...mlResponse.data,
    });
  } catch (error) {
    console.error("❌ ML Service Error:", error.message);
    res.status(500).json({
      error: "Image analysis failed",
      debug: error.message.includes("ECONNREFUSED")
        ? "Start ML service on port 5001"
        : "ML service error",
    });
  }
};




// Get scan history
exports.getHistory = async (req, res) => {
  try {
    const { phone } = req.query;
    const query = phone ? { phone } : {};

    const scans = await Scan.find(query)
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      scans,
      count: scans.length,
      phone: phone || "all",
    });
  } catch (error) {
    console.error("History error:", error);
    res.status(500).json({ error: "Failed to get scan history" });
  }
};

// Delete a scan by id
exports.deleteScan = async (req, res) => {
  try {
    const { id } = req.params;
    const scan = await Scan.findById(id);
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan not found' });
    }

    // Optionally delete the image file too
    if (scan.imageUrl) {
      const fs = require('fs');
      const path = require('path');
      const filePath = path.join(__dirname, '..', scan.imageUrl); // imageUrl starts with /uploads
      fs.unlink(filePath, () => {}); // ignore errors if file missing
    }

    await scan.deleteOne();

    res.json({ success: true, message: 'Scan deleted' });
  } catch (error) {
    console.error('Delete scan error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete scan' });
  }
};



