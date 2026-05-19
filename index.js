const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const Resource = require("./models/Resource");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://SE12:CSH2026@cluster0.tf3jmpg.mongodb.net/Lucas?appName=Cluster0";

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use((req, res, next) => {
  console.log(`${req.method}: ${req.path}`);
  next();
});

app.get("/", async (req, res, next) => {
  try {
    const featuredResources = await Resource.find({ isFeatured: true })
      .sort({ createdAt: -1 })
      .limit(6);
    const recentResources = await Resource.find()
      .sort({ createdAt: -1 })
      .limit(8);
    res.render("index", { featuredResources, recentResources });
  } catch (error) {
    next(error);
  }
});

app.get("/featured", async (req, res, next) => {
  try {
    const resources = await Resource.find({ isFeatured: true }).sort({ createdAt: -1 });
    res.render("featured", { resources });
  } catch (error) {
    next(error);
  }
});

app.get("/recent", async (req, res, next) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 }).limit(12);
    res.render("recent", { resources });
  } catch (error) {
    next(error);
  }
});

app.get("/resources/new", (req, res) => {
  res.render("new");
});

app.post("/resources", async (req, res, next) => {
  try {
    const { title, author, topic, description, link, isFeatured } = req.body;
    await Resource.create({
      title,
      author,
      topic,
      description,
      link,
      isFeatured: isFeatured === "on",
    });
    res.redirect("/");
  } catch (error) {
    next(error);
  }
});

app.get("/resources/:id", async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).render("404");
    }
    res.render("show", { resource });
  } catch (error) {
    next(error);
  }
});

app.get("/resources/:id/edit", async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).render("404");
    }
    res.render("edit", { resource });
  } catch (error) {
    next(error);
  }
});

app.post("/resources/:id/update", async (req, res, next) => {
  try {
    const { title, author, topic, description, link, isFeatured } = req.body;
    await Resource.findByIdAndUpdate(
      req.params.id,
      {
        title,
        author,
        topic,
        description,
        link,
        isFeatured: isFeatured === "on",
      },
      { new: true, runValidators: true }
    );
    res.redirect(`/resources/${req.params.id}`);
  } catch (error) {
    next(error);
  }
});

app.post("/resources/:id/favorite", async (req, res, next) => {
  try {
    await Resource.findByIdAndUpdate(req.params.id, { $inc: { favorites: 1 } });
    res.redirect(`/resources/${req.params.id}`);
  } catch (error) {
    next(error);
  }
});

app.post("/resources/:id/comment", async (req, res, next) => {
  try {
    const { name, comment, rating } = req.body;
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).render("404");
    }

    const numericRating = Number(rating) || 0;
    resource.comments.push({
      name: name ? name.trim() : "Anonymous",
      text: comment,
      rating: numericRating > 0 ? Math.min(5, Math.max(1, numericRating)) : undefined,
    });

    const ratedComments = resource.comments.filter((item) => typeof item.rating === "number");
    resource.ratingCount = ratedComments.length;
    resource.ratingAverage = resource.ratingCount
      ? ratedComments.reduce((sum, item) => sum + item.rating, 0) / resource.ratingCount
      : 0;

    await resource.save();
    res.redirect(`/resources/${req.params.id}`);
  } catch (error) {
    next(error);
  }
});

app.post("/resources/:id/delete", async (req, res, next) => {
  try {
    await Resource.findByIdAndDelete(req.params.id);
    res.redirect("/");
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).render("404");
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).render("error", { error });
});

async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to connect to MongoDB", error);
    process.exit(1);
  }
}

startServer();
