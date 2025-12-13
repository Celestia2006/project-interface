// In-memory OTP storage for demo mode
const otpStore = new Map();



// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// In-memory user storage for demo mode
const userStore = new Map();

const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

exports.sendOtp = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "Phone number is required" });
    }

    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ error: "Invalid phone number format" });
    }

    // add country code for Twilio
    const fullPhone = `+91${phone}`;

    await client.verify.v2
      .services(verifyServiceSid)
      .verifications.create({ to: fullPhone, channel: "sms" });

    res.json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    console.error("Send OTP Error:", error);
    res.status(500).json({ error: "Failed to send OTP" });
  }
};


// Sign Up
exports.signup = async (req, res) => {
  try {
    const { name, phone } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: "Name and phone required" });
    }

    const User = require("../models/User");

    let user = await User.findOne({ phone });

    if (user) {
      return res.status(409).json({
        success: false,
        alreadyRegistered: true,
        message: "This phone number is already registered. Please sign in.",
      });
    }

    user = new User({ name, phone });
    await user.save();

    return res.json({
      success: true,
      message: "Registration successful",
      user: { id: user._id, name: user.name, phone: user.phone },
    });
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(400).json({ error: "Signup failed" });
  }
};





// Sign In
/*exports.signin = async (req, res) => {
  const User = require("../models/User");
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: "Phone and OTP are required" });
    }

    // Verify OTP (keep your existing OTP logic)
    //const storedData = otpStore.get(phone);
    if (!storedData) {
      return res
        .status(400)
        .json({ error: "OTP not found. Please request a new one." });
    }
    if (Date.now() > storedData.expiresAt) {
      otpStore.delete(phone);
      return res
        .status(400)
        .json({ error: "OTP has expired. Please request a new one." });
    }
    if (storedData.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }
    otpStore.delete(phone);

    // ✅ FIND USER FROM MONGODB (REPLACE userStore)
    let user = await User.findOne({ phone });

    if (!user) {
      return res
        .status(404)
        .json({ error: "User not found. Please sign up first." });
    }

    return res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name, // ← Now from MongoDB!
        phone: user.phone,
      },
      message: "Login successful",
    });
  } catch (error) {
    console.error("Signin Error:", error);
    res.status(500).json({ error: "Login failed" });
  }
};*/

// Sign In (after Twilio verification)
exports.signin = async (req, res) => {
  const User = require("../models/User");
  try {
    const { phone } = req.body;   // no otp here
    if (!phone) {
      return res.status(400).json({ error: "Phone is required" });
    }

    let user = await User.findOne({ phone });
    if (!user) {
      return res
        .status(404)
        .json({ error: "User not found. Please sign up first." });
    }

    return res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
      },
      message: "Login successful",
    });
  } catch (error) {
    console.error("Signin Error:", error);
    res.status(500).json({ error: "Login failed" });
  }
};

