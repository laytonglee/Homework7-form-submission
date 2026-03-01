const express = require("express");
const { engine } = require("express-handlebars");
const multiparty = require("multiparty");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

// Configure Handlebars
app.engine("hbs", engine({ extname: ".hbs", defaultLayout: "main" }));
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

// Serve static files from /public
app.use(express.static(path.join(__dirname, "public")));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// GET /register - show the registration form
app.get("/register", (req, res) => {
  res.render("register");
});

// POST /register - handle form submission
app.post("/register", (req, res) => {
  // 1. Initialize the multiparty form
  const form = new multiparty.Form();

  // 2. Parse the request
  form.parse(req, (err, fields, files) => {
    if (err) {
      return res.status(500).send("Error parsing the form.");
    }

    // Extract field values
    const name = fields.name ? fields.name[0] : "";
    const email = fields.email ? fields.email[0] : "";
    const course = fields.course ? fields.course[0] : "";

    // 3. Validation - check if a file was uploaded
    if (
      !files.profilePicture ||
      files.profilePicture.length === 0 ||
      files.profilePicture[0].size === 0
    ) {
      return res.status(400).send("Please upload a profile picture.");
    }

    const uploadedFile = files.profilePicture[0];
    const originalFilename = uploadedFile.originalFilename;
    const tempPath = uploadedFile.path;

    // (Optional) Check if the file is an image
    const allowedExtensions = [".jpg", ".jpeg", ".png"];
    const ext = path.extname(originalFilename).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return res
        .status(400)
        .send("Only .jpg, .jpeg, and .png files are allowed.");
    }

    // 4. File Handling - move file from temp to ./public/uploads
    const newFilename = Date.now() + "-" + originalFilename;
    const destPath = path.join(uploadsDir, newFilename);

    fs.rename(tempPath, destPath, (err) => {
      if (err) {
        // If rename fails across devices, fall back to copy + delete
        const readStream = fs.createReadStream(tempPath);
        const writeStream = fs.createWriteStream(destPath);
        readStream.pipe(writeStream);
        writeStream.on("finish", () => {
          fs.unlink(tempPath, () => {});
          // 5. Render the profile view
          res.render("profile", {
            name: name,
            email: email,
            course: course,
            imagePath: "/uploads/" + newFilename,
          });
        });
        writeStream.on("error", () => {
          return res.status(500).send("Error saving the file.");
        });
      } else {
        // 5. Render the profile view
        res.render("profile", {
          name: name,
          email: email,
          course: course,
          imagePath: "/uploads/" + newFilename,
        });
      }
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
