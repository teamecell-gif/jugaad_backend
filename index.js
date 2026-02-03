require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

/* -------------------- MIDDLEWARE -------------------- */

app.use(express.json());
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
  })
);

/* -------------------- DATABASE -------------------- */

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("❌ MongoDB Error:", err));

/* -------------------- SCHEMA -------------------- */

const TeamSchema = new mongoose.Schema({
  teamName: { type: String, required: true, unique: true },
  teamSize: { type: Number, required: true },

  teamLeaderName: { type: String, required: true },
  teamMembers: [{ type: String }],

  email: { type: String, required: true, unique: true },
  phoneNumber: { type: String, required: true },

  createdAt: { type: Date, default: Date.now },
});

const Team = mongoose.model("Team", TeamSchema);

/* -------------------- ROUTES -------------------- */

app.get("/", (_, res) => {
  res.send("🚀 Wall Street Backend Running");
});

app.post("/api/register", async (req, res) => {
  try {
    const {
      teamName,
      teamSize,
      teamLeaderName,
      email,
      phoneNumber,
      ...rest
    } = req.body;

    /* ---------- basic validation ---------- */

    if (!teamLeaderName || !email || !phoneNumber) {
      return res.status(400).json({
        error: "Required fields missing",
      });
    }

    /* ---------- build teamMembers array ---------- */

    let teamMembers = [];

    if (teamSize > 1) {
      for (let i = 1; i < teamSize; i++) {
        if (!rest[`teamMember${i}`]) {
          return res.status(400).json({
            error: `Team member ${i} missing`,
          });
        }
        teamMembers.push(rest[`teamMember${i}`]);
      }
    }

    /* ---------- uniqueness ---------- */

    const existing = await Team.findOne({
      $or: [{ email }, { teamName }],
    });

    if (existing) {
      return res.status(400).json({
        error: "Team name or email already exists",
      });
    }

    /* ---------- save ---------- */

    const newTeam = new Team({
      teamName: teamName || teamLeaderName, // fallback for individual
      teamSize: teamSize || 1,
      teamLeaderName,
      teamMembers,
      email,
      phoneNumber,
    });

    await newTeam.save();

    res.status(201).json({
      message: "Registration successful",
    });
  } catch (error) {
    console.error("❌ Register Error:", error);
    res.status(500).json({
      error: "Server error",
    });
  }
});

/* -------------------- SERVER -------------------- */

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running on port ${PORT}`)
);
